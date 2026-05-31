import { useEffect, useMemo, useRef, useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import type { InspirationPin, PaletteColor } from "../data/types";

const GENERIC_TAGS = ["Attire", "Decor", "Cake", "Flowers", "Venue", "Stationery"];

// Generous cap on the original file — we downscale it ourselves before storing,
// so what matters for memory/JSON is the post-downscale size, not the upload size.
const MAX_UPLOAD_BYTES = 25_000_000;
// Resize dimension for stored images. Pins render at most a few hundred px on
// canvas, so 1200 on the long side is plenty crisp without bloating memory or DB.
const STORED_IMAGE_MAX_EDGE = 1200;
const STORED_IMAGE_QUALITY = 0.85;
// Anything stored beyond this gets auto-migrated on next page load. ~600KB of
// base64 ≈ a 450KB JPEG, comfortably above the post-downscale ceiling.
const REMIGRATE_DATAURL_LEN = 600_000;

const CANVAS_HEIGHT = 720;
const CANVAS_PAD = 30;
const DEFAULT_PIN_W = 200;
const DEFAULT_PIN_H = 160;
const MIN_PIN_W = 60;
const MIN_PIN_H = 50;
const ROTATE_HANDLE_OFFSET = 28; // px above the pin's top edge

type DragMode = "move" | "resize" | "rotate";

interface DragState {
  id: string;
  mode: DragMode;
  startMouseX: number;
  startMouseY: number;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  startRotationDeg: number;
  /** For rotate mode: angle (radians) from pin center to mouse at drag start. */
  startAngleRad: number;
}

interface Resolved {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

/**
 * Fill in defaults for legacy pins that don't yet have canvas coordinates.
 * Lays them out in a soft grid based on their index in the array.
 */
function resolvePin(pin: InspirationPin, idx: number, canvasW: number): Resolved {
  const w = pin.width ?? DEFAULT_PIN_W;
  const h = pin.height ?? DEFAULT_PIN_H;
  if (pin.x != null && pin.y != null) {
    return { x: pin.x, y: pin.y, width: w, height: h, rotation: pin.rotation ?? 0 };
  }
  const cols = Math.max(1, Math.floor((canvasW - CANVAS_PAD * 2) / (DEFAULT_PIN_W + 30)));
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const x = CANVAS_PAD + col * (DEFAULT_PIN_W + 30) + DEFAULT_PIN_W / 2;
  const y = CANVAS_PAD + row * (DEFAULT_PIN_H + 30) + DEFAULT_PIN_H / 2;
  return { x, y, width: w, height: h, rotation: pin.rotation ?? 0 };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed to load"));
    img.src = src;
  });
}

/**
 * Resize a data-URL image to `maxEdge` on its longer side and re-encode as JPEG.
 * Returns the original data URL if it's already smaller than `maxEdge` or if
 * decoding fails. This is the key defence against OOM crashes — without it,
 * a single 4000×3000 phone photo decodes into ~48MB of bitmap memory.
 */
async function downscaleDataUrl(
  dataUrl: string,
  maxEdge = STORED_IMAGE_MAX_EDGE,
  quality = STORED_IMAGE_QUALITY,
): Promise<{ dataUrl: string; width: number; height: number }> {
  let img: HTMLImageElement;
  try {
    img = await loadImage(dataUrl);
  } catch {
    return { dataUrl, width: 0, height: 0 };
  }
  const longSide = Math.max(img.naturalWidth, img.naturalHeight);
  if (longSide <= maxEdge) {
    return { dataUrl, width: img.naturalWidth, height: img.naturalHeight };
  }
  const scale = maxEdge / longSide;
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl, width: img.naturalWidth, height: img.naturalHeight };
  ctx.drawImage(img, 0, 0, w, h);
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), width: w, height: h };
}

export function InspirationPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<InspirationPin | null>(null);
  const [editColor, setEditColor] = useState<PaletteColor | null>(null);
  const [lightbox, setLightbox] = useState<InspirationPin | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  /** Live transform overrides during a drag — committed on mouseup. */
  const [liveTransform, setLiveTransform] = useState<Resolved | null>(null);
  const [canvasW, setCanvasW] = useState(900);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const migratedRef = useRef(false);
  const [confirm, confirmNode] = useConfirm();

  // Track canvas width so default placement can grid pins responsively.
  useEffect(() => {
    if (!canvasRef.current) return;
    const el = canvasRef.current;
    const update = () => setCanvasW(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // One-time migration: shrink pins that were saved before downscaling existed.
  // Without this, a board full of phone-camera photos OOMs on every page load.
  useEffect(() => {
    if (migratedRef.current) return;
    if (data.inspiration.length === 0) return;
    migratedRef.current = true;
    const oversized = data.inspiration.filter(
      (p) => p.image && p.image.startsWith("data:") && p.image.length > REMIGRATE_DATAURL_LEN,
    );
    if (oversized.length === 0) return;
    void (async () => {
      // Process sequentially — running many canvas decodes in parallel can
      // itself spike memory and undo the win we're trying to get.
      for (const pin of oversized) {
        if (!pin.image) continue;
        try {
          const { dataUrl } = await downscaleDataUrl(pin.image);
          if (dataUrl !== pin.image && dataUrl.length < pin.image.length) {
            await updateItem("inspiration", pin.id, { image: dataUrl });
          }
        } catch {
          // Skip — leave the original; nothing worse happens than what was already happening.
        }
      }
    })();
  }, [data.inspiration, updateItem]);

  const tagSuggestions = useMemo(
    () => Array.from(new Set([...data.events.map((e) => e.label), ...GENERIC_TAGS])),
    [data.events],
  );
  const defaultTag = tagSuggestions[0] ?? "Decor";

  // Resolve every pin once per render so all interactions share the same coordinates.
  const resolvedPins = useMemo(
    () => data.inspiration.map((p, i) => ({ pin: p, t: resolvePin(p, i, canvasW) })),
    [data.inspiration, canvasW],
  );

  const savePin = async () => {
    if (!editing) return;
    const exists = data.inspiration.some((x) => x.id === editing.id);
    if (exists) await updateItem("inspiration", editing.id, editing);
    else await addItem("inspiration", editing);
    setEditing(null);
    setUploadError(null);
  };

  const saveColor = async () => {
    if (!editColor) return;
    const exists = data.palette.some((x) => x.id === editColor.id);
    if (exists) await updateItem("palette", editColor.id, editColor);
    else await addItem("palette", editColor);
    setEditColor(null);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file || !editing) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("That file is huge — please pick something under 25 MB.");
      return;
    }
    setUploadError(null);
    try {
      const original = await readFileAsDataUrl(file);
      const { dataUrl, width, height } = await downscaleDataUrl(original);
      const next: InspirationPin = { ...editing, image: dataUrl };
      if (width > 0 && height > 0) {
        // Default canvas size: ~240px on the long side so new pins land sensibly.
        const scale = 240 / Math.max(width, height);
        next.width = Math.round(width * scale);
        next.height = Math.round(height * scale);
      }
      setEditing(next);
    } catch {
      setUploadError("Couldn't read that image — try a different file.");
    }
  };

  const handleImageUrl = async (url: string) => {
    if (!editing) return;
    if (!url) {
      setEditing({ ...editing, image: undefined });
      return;
    }
    // Linked URLs aren't stored as data URLs, so they don't bloat state — but
    // we still probe them to set a sensible initial pin size.
    const next: InspirationPin = { ...editing, image: url };
    try {
      const img = await loadImage(url);
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w > 0 && h > 0) {
        const scale = 240 / Math.max(w, h);
        next.width = Math.round(w * scale);
        next.height = Math.round(h * scale);
      }
    } catch {
      // Bad URL — leave dimensions alone; user can resize manually.
    }
    setEditing(next);
  };

  const startDrag = (
    e: React.MouseEvent,
    mode: DragMode,
    pin: InspirationPin,
    t: Resolved,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startAngleRad = Math.atan2(e.clientY - 0, e.clientX - 0); // overwritten below for rotate
    const cx = canvasRef.current?.getBoundingClientRect().left ?? 0;
    const cy = canvasRef.current?.getBoundingClientRect().top ?? 0;
    const angleStart =
      mode === "rotate"
        ? Math.atan2(e.clientY - (cy + t.y), e.clientX - (cx + t.x))
        : startAngleRad;
    setSelectedId(pin.id);
    setDrag({
      id: pin.id,
      mode,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: t.x,
      startY: t.y,
      startW: t.width,
      startH: t.height,
      startRotationDeg: t.rotation,
      startAngleRad: angleStart,
    });
    setLiveTransform({
      x: t.x,
      y: t.y,
      width: t.width,
      height: t.height,
      rotation: t.rotation,
    });
  };

  // Global mouse handlers while dragging — compute the new transform in screen space.
  useEffect(() => {
    if (!drag) return;

    const onMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const dx = e.clientX - drag.startMouseX;
      const dy = e.clientY - drag.startMouseY;

      if (drag.mode === "move") {
        const nx = Math.max(
          CANVAS_PAD,
          Math.min(rect.width - CANVAS_PAD, drag.startX + dx),
        );
        const ny = Math.max(
          CANVAS_PAD,
          Math.min(rect.height - CANVAS_PAD, drag.startY + dy),
        );
        setLiveTransform({
          x: nx,
          y: ny,
          width: drag.startW,
          height: drag.startH,
          rotation: drag.startRotationDeg,
        });
        return;
      }

      if (drag.mode === "resize") {
        // Convert mouse position into the pin's local (unrotated) frame to handle rotated pins.
        const mxLocal = e.clientX - rect.left - drag.startX;
        const myLocal = e.clientY - rect.top - drag.startY;
        const r = (drag.startRotationDeg * Math.PI) / 180;
        const cos = Math.cos(-r);
        const sin = Math.sin(-r);
        const lx = cos * mxLocal - sin * myLocal;
        const ly = sin * mxLocal + cos * myLocal;
        // The bottom-right corner sits at (w/2, h/2) in local coords.
        // Maintain aspect ratio by scaling both axes uniformly along the diagonal.
        const startDiag = Math.hypot(drag.startW / 2, drag.startH / 2);
        const newDiag = Math.max(Math.hypot(lx, ly), 30);
        const scale = newDiag / startDiag;
        const nw = Math.max(MIN_PIN_W, drag.startW * scale);
        const nh = Math.max(MIN_PIN_H, drag.startH * scale);
        setLiveTransform({
          x: drag.startX,
          y: drag.startY,
          width: nw,
          height: nh,
          rotation: drag.startRotationDeg,
        });
        return;
      }

      // rotate: angle from pin center to current mouse, minus angle at drag start.
      const angleNow = Math.atan2(
        e.clientY - (rect.top + drag.startY),
        e.clientX - (rect.left + drag.startX),
      );
      const deltaDeg = ((angleNow - drag.startAngleRad) * 180) / Math.PI;
      let next = drag.startRotationDeg + deltaDeg;
      // Soft snap to 0/90/180/270 within 4° for a satisfying click into orthogonal.
      const snapTargets = [-360, -270, -180, -90, 0, 90, 180, 270, 360];
      for (const s of snapTargets) {
        if (Math.abs(next - s) < 4) {
          next = s;
          break;
        }
      }
      setLiveTransform({
        x: drag.startX,
        y: drag.startY,
        width: drag.startW,
        height: drag.startH,
        rotation: next,
      });
    };

    const onUp = () => {
      // Commit the live transform to the model.
      setDrag((d) => {
        if (!d) return null;
        setLiveTransform((lt) => {
          if (lt) {
            void updateItem("inspiration", d.id, {
              x: Math.round(lt.x),
              y: Math.round(lt.y),
              width: Math.round(lt.width),
              height: Math.round(lt.height),
              rotation: +lt.rotation.toFixed(2),
            });
          }
          return null;
        });
        return null;
      });
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [drag, updateItem]);

  const newPinAtCenter = (): InspirationPin => ({
    id: uid("i"),
    color: "#f6d9d6",
    note: "",
    tag: defaultTag,
    x: Math.round(canvasW / 2),
    y: Math.round(CANVAS_HEIGHT / 2),
    width: DEFAULT_PIN_W,
    height: DEFAULT_PIN_H,
    rotation: 0,
  });

  return (
    <div>
      <PageHead
        eyebrow="Mood & colour"
        title="Inspiration"
        sub="The swatches, the details, the little references that stitch our look together."
      />

      <div style={{ marginBottom: 44 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 14,
          }}
        >
          <div>
            <div className="eyebrow">Colour theme</div>
            <h2 style={{ fontSize: 26, fontStyle: "italic", marginTop: 6 }}>Our palette</h2>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setEditColor({ id: uid("c"), name: "", hex: "#f6d9d6" })}
          >
            {I.plus} Add colour
          </button>
        </div>
        <div
          className="grid"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14 }}
        >
          {data.palette.map((c) => (
            <div
              key={c.id}
              className="card-flush"
              style={{ cursor: "pointer" }}
              onClick={() => setEditColor({ ...c })}
            >
              <div style={{ background: c.hex, height: 140, position: "relative" }}>
                <button
                  className="btn btn-sm btn-danger"
                  style={{ position: "absolute", top: 8, right: 8, opacity: 0.9 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    confirm(`Remove ${c.name}?`, () => {
                      void removeItem("palette", c.id);
                    });
                  }}
                >
                  {I.trash}
                </button>
              </div>
              <div style={{ padding: "12px 14px" }}>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{c.name}</div>
                <div style={{ color: "var(--ink-muted)", fontSize: 12 }} className="mono">
                  {c.hex.toUpperCase()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 14,
          }}
        >
          <div>
            <div className="eyebrow">Inspiration board</div>
            <h2 style={{ fontSize: 26, fontStyle: "italic", marginTop: 6 }}>The vibe</h2>
            <div style={{ color: "var(--ink-muted)", fontSize: 13, marginTop: 4 }}>
              Click a pin to select. Drag to move, corner to resize, top handle to rotate.
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setEditing(newPinAtCenter())}>
            {I.plus} Add pin
          </button>
        </div>

        <div
          ref={canvasRef}
          onMouseDown={(e) => {
            // Click on empty canvas deselects.
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
          style={{
            position: "relative",
            backgroundImage: `linear-gradient(135deg, var(--cream-2), var(--paper)),
              repeating-linear-gradient(0deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px),
              repeating-linear-gradient(90deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px)`,
            borderRadius: "var(--r-lg)",
            border: "1px solid var(--line)",
            height: CANVAS_HEIGHT,
            overflow: "hidden",
            userSelect: drag ? "none" : "auto",
          }}
        >
          {data.inspiration.length === 0 && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
                color: "var(--ink-muted)",
                fontFamily: "var(--serif)",
                fontStyle: "italic",
                fontSize: 18,
              }}
            >
              Pin a photo or swatch to start moodboarding.
            </div>
          )}
          {resolvedPins.map(({ pin, t: baseT }) => {
            const t =
              drag && drag.id === pin.id && liveTransform ? liveTransform : baseT;
            const isSelected = selectedId === pin.id;
            const isDragging = drag?.id === pin.id;
            return (
              <div
                key={pin.id}
                style={{
                  position: "absolute",
                  left: t.x,
                  top: t.y,
                  width: t.width,
                  height: t.height,
                  // translate(-50%,-50%) puts the pin's center on (x,y); rotation pivots there.
                  transform: `translate(-50%, -50%) rotate(${t.rotation}deg)`,
                  transformOrigin: "center center",
                  transition: isDragging ? "none" : "box-shadow 0.15s",
                  boxShadow: isSelected
                    ? "0 0 0 2px var(--rose), var(--shadow-md)"
                    : "var(--shadow-sm)",
                  background: pin.image ? "var(--paper)" : pin.color,
                  borderRadius: 6,
                  overflow: "visible",
                  cursor: isDragging ? "grabbing" : "grab",
                }}
                onMouseDown={(e) => startDrag(e, "move", pin, baseT)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(pin.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (pin.image) setLightbox(pin);
                  else setEditing({ ...pin });
                }}
              >
                {/* Pin body */}
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    overflow: "hidden",
                    borderRadius: 6,
                    background: pin.color,
                    position: "relative",
                  }}
                >
                  {pin.image && (
                    <img
                      src={pin.image}
                      alt={pin.note || pin.tag}
                      draggable={false}
                      decoding="async"
                      loading="lazy"
                      style={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        pointerEvents: "none",
                      }}
                    />
                  )}
                  <span
                    className="chip"
                    style={{
                      position: "absolute",
                      bottom: 6,
                      left: 6,
                      background: "rgba(255,255,255,0.85)",
                      fontSize: 10.5,
                      pointerEvents: "none",
                    }}
                  >
                    {pin.tag}
                  </span>
                  {pin.note && !pin.image && (
                    <div
                      style={{
                        position: "absolute",
                        bottom: 22,
                        left: 6,
                        right: 6,
                        fontFamily: "var(--serif)",
                        fontStyle: "italic",
                        fontSize: 12,
                        color: "var(--ink)",
                        pointerEvents: "none",
                      }}
                    >
                      {pin.note}
                    </div>
                  )}
                </div>

                {/* Selection chrome — only on the selected pin */}
                {isSelected && (
                  <>
                    {/* Toolbar (counter-rotated so buttons stay readable) */}
                    <div
                      style={{
                        position: "absolute",
                        bottom: -40,
                        left: "50%",
                        transform: `translateX(-50%) rotate(${-t.rotation}deg)`,
                        display: "flex",
                        gap: 4,
                        background: "var(--paper)",
                        border: "1px solid var(--line)",
                        borderRadius: 999,
                        padding: 4,
                        boxShadow: "var(--shadow-sm)",
                        zIndex: 5,
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      <button
                        className="btn btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditing({ ...pin });
                        }}
                        title="Edit pin"
                      >
                        {I.edit}
                      </button>
                      {pin.image && (
                        <button
                          className="btn btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightbox(pin);
                          }}
                          title="View full size"
                        >
                          ⛶
                        </button>
                      )}
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          confirm("Remove pin?", () => {
                            void removeItem("inspiration", pin.id);
                          });
                        }}
                        title="Remove pin"
                      >
                        {I.trash}
                      </button>
                    </div>

                    {/* Rotate handle (top center, above pin) */}
                    <div
                      onMouseDown={(e) => startDrag(e, "rotate", pin, baseT)}
                      title="Rotate"
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -ROTATE_HANDLE_OFFSET,
                        transform: "translateX(-50%)",
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: "var(--paper)",
                        border: "2px solid var(--rose)",
                        cursor: "grab",
                        zIndex: 6,
                      }}
                    />
                    {/* Tether line from rotate handle to pin */}
                    <div
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -ROTATE_HANDLE_OFFSET + 16,
                        width: 2,
                        height: ROTATE_HANDLE_OFFSET - 16,
                        background: "var(--rose)",
                        transform: "translateX(-50%)",
                        pointerEvents: "none",
                        opacity: 0.6,
                      }}
                    />
                    {/* Resize handle (bottom-right corner) */}
                    <div
                      onMouseDown={(e) => startDrag(e, "resize", pin, baseT)}
                      title="Resize"
                      style={{
                        position: "absolute",
                        right: -7,
                        bottom: -7,
                        width: 14,
                        height: 14,
                        borderRadius: 3,
                        background: "var(--paper)",
                        border: "2px solid var(--rose)",
                        cursor: "nwse-resize",
                        zIndex: 6,
                      }}
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => {
            setEditing(null);
            setUploadError(null);
          }}
          title="Pin"
          footer={
            <>
              <button
                className="btn"
                onClick={() => {
                  setEditing(null);
                  setUploadError(null);
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  void savePin();
                }}
              >
                Save
              </button>
            </>
          }
        >
          <div className="field">
            <label className="label">Image</label>
            {editing.image ? (
              <div
                style={{
                  position: "relative",
                  marginBottom: 8,
                  border: "1px solid var(--line)",
                  borderRadius: 8,
                  overflow: "hidden",
                  background: "var(--cream-2)",
                }}
              >
                <img
                  src={editing.image}
                  alt=""
                  decoding="async"
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 280,
                    objectFit: "contain",
                  }}
                />
                <button
                  className="btn btn-sm btn-danger"
                  style={{ position: "absolute", top: 8, right: 8 }}
                  onClick={() => setEditing({ ...editing, image: undefined })}
                >
                  Remove image
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  padding: 14,
                  border: "1px dashed var(--line)",
                  borderRadius: 8,
                  background: "var(--cream-2)",
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {I.plus} Upload photo
                  </button>
                  <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                    or paste an image URL below
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    void handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <input
                  className="input"
                  placeholder="https://…"
                  onBlur={(e) => {
                    void handleImageUrl(e.target.value.trim());
                  }}
                />
                {uploadError && (
                  <div style={{ color: "var(--err)", fontSize: 12 }}>{uploadError}</div>
                )}
              </div>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label className="label">Swatch</label>
              <input
                className="input"
                type="color"
                value={editing.color}
                onChange={(e) => setEditing({ ...editing, color: e.target.value })}
                style={{ height: 44 }}
              />
            </div>
            <div className="field">
              <label className="label">Event tag</label>
              <input
                className="input"
                list="pin-tags"
                value={editing.tag}
                onChange={(e) => setEditing({ ...editing, tag: e.target.value })}
              />
              <datalist id="pin-tags">
                {tagSuggestions.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="field">
            <label className="label">Note</label>
            <textarea
              className="textarea"
              value={editing.note}
              onChange={(e) => setEditing({ ...editing, note: e.target.value })}
            />
          </div>
        </Modal>
      )}

      {editColor && (
        <Modal
          open
          onClose={() => setEditColor(null)}
          title="Colour"
          footer={
            <>
              <button className="btn" onClick={() => setEditColor(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void saveColor(); }}>Save</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Name</label>
            <input
              className="input"
              value={editColor.name}
              onChange={(e) => setEditColor({ ...editColor, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="label">Hex</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="input"
                type="color"
                value={editColor.hex}
                onChange={(e) => setEditColor({ ...editColor, hex: e.target.value })}
                style={{ width: 80, height: 44 }}
              />
              <input
                className="input"
                value={editColor.hex}
                onChange={(e) => setEditColor({ ...editColor, hex: e.target.value })}
              />
            </div>
          </div>
        </Modal>
      )}

      {lightbox && (
        <Modal
          open
          onClose={() => setLightbox(null)}
          title={lightbox.tag}
          maxWidth={900}
          footer={
            <>
              <button
                className="btn"
                onClick={() => {
                  setEditing({ ...lightbox });
                  setLightbox(null);
                }}
              >
                {I.edit} Edit
              </button>
              <button className="btn" onClick={() => setLightbox(null)}>
                Close
              </button>
            </>
          }
        >
          {lightbox.image && (
            <img
              src={lightbox.image}
              alt={lightbox.note || lightbox.tag}
              decoding="async"
              style={{
                display: "block",
                width: "100%",
                maxHeight: "70vh",
                objectFit: "contain",
                background: "var(--cream-2)",
                borderRadius: 6,
              }}
            />
          )}
          {lightbox.note && (
            <div
              style={{
                marginTop: 14,
                fontFamily: "var(--serif)",
                fontStyle: "italic",
                fontSize: 15,
                lineHeight: 1.5,
              }}
            >
              {lightbox.note}
            </div>
          )}
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
