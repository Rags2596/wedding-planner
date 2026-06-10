import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import type { InspirationPin, PaletteColor } from "../data/types";
import { canvasScale, clampToRef, toRef, toScreen } from "../utils/canvasScale";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";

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

// Pin coordinates/sizes are stored in a fixed *reference* space and scaled
// uniformly to the actual canvas width, so phones see the same board smaller
// instead of pins clipped away by overflow:hidden.
const REF_W = 1100;
const REF_H = CANVAS_HEIGHT;
const CLAMP_MARGIN = 60; // rescue margin for legacy pins stored off-canvas
const DRAG_THRESHOLD_PX = 6; // movement below this is a tap, not a drag
const HANDLE_HIT = 44; // finger-sized hit area for resize/rotate handles
const HANDLE_VISUAL = 24; // the visible part of those handles
const TOOLBAR_CLEARANCE = 56; // px of room the toolbar needs below a pin

/** "View full size" toolbar icon — the shared icon set has no expand glyph. */
const expandIcon = (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </svg>
);

type DragMode = "move" | "resize" | "rotate";

interface DragState {
  id: string;
  mode: DragMode;
  /** Whether the pin was already selected when the pointer went down (tap-to-open). */
  wasSelected: boolean;
  startPointerX: number;
  startPointerY: number;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  startRotationDeg: number;
  /** For rotate mode: angle (radians) from pin center to pointer at drag start. */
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
 * Fill in defaults for legacy pins that don't yet have canvas coordinates,
 * laying them out in a soft grid, and clamp stored centers into the reference
 * box so pins saved off-canvas by older desktop layouts stay reachable.
 * All values returned are in reference space.
 */
function resolvePin(pin: InspirationPin, idx: number): Resolved {
  const w = pin.width ?? DEFAULT_PIN_W;
  const h = pin.height ?? DEFAULT_PIN_H;
  if (pin.x != null && pin.y != null) {
    const { x, y } = clampToRef(pin.x, pin.y, { refW: REF_W, refH: REF_H, margin: CLAMP_MARGIN });
    return { x, y, width: w, height: h, rotation: pin.rotation ?? 0 };
  }
  const cols = Math.max(1, Math.floor((REF_W - CANVAS_PAD * 2) / (DEFAULT_PIN_W + 30)));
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
  /** Live transform overrides during a drag — committed on pointerup. */
  const [liveTransform, setLiveTransform] = useState<Resolved | null>(null);
  /** Ref mirror of liveTransform so pointerup can commit without a setState-in-updater. */
  const liveRef = useRef<Resolved | null>(null);
  const setLive = (v: Resolved | null) => {
    liveRef.current = v;
    setLiveTransform(v);
  };
  const [canvasW, setCanvasW] = useState(900);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const migratedRef = useRef(false);
  /** True once the active pointer drag has moved past the tap threshold. */
  const movedRef = useRef(false);
  const [confirm, confirmNode] = useConfirm();

  /** Uniform scale from reference space to the rendered canvas. */
  const s = canvasScale(REF_W, canvasW);

  // Track canvas width so the board can scale to phones.
  useEffect(() => {
    if (!canvasRef.current) return;
    const el = canvasRef.current;
    const update = () => {
      const w = el.getBoundingClientRect().width || el.clientWidth;
      if (w > 0) setCanvasW(w);
    };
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
    () => data.inspiration.map((p, i) => ({ pin: p, t: resolvePin(p, i) })),
    [data.inspiration],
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
    e: React.PointerEvent,
    mode: DragMode,
    pin: InspirationPin,
    t: Resolved,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    movedRef.current = false;
    const rect = canvasRef.current?.getBoundingClientRect();
    const cx = rect?.left ?? 0;
    const cy = rect?.top ?? 0;
    const angleStart =
      mode === "rotate"
        ? Math.atan2(e.clientY - (cy + toScreen(t.y, s)), e.clientX - (cx + toScreen(t.x, s)))
        : 0;
    setDrag({
      id: pin.id,
      mode,
      wasSelected: selectedId === pin.id,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      startX: t.x,
      startY: t.y,
      startW: t.width,
      startH: t.height,
      startRotationDeg: t.rotation,
      startAngleRad: angleStart,
    });
    setSelectedId(pin.id);
    setLive({
      x: t.x,
      y: t.y,
      width: t.width,
      height: t.height,
      rotation: t.rotation,
    });
  };

  // Open a pin: lightbox for images, the editor for colour swatches.
  const openPin = (pin: InspirationPin) => {
    if (pin.image) setLightbox(pin);
    else setEditing({ ...pin });
  };

  // Global pointer handlers while dragging — convert screen deltas to
  // reference space, keep the transform local, and persist only at pointerup.
  useEffect(() => {
    if (!drag) return;
    const scale = canvasScale(REF_W, canvasW);

    const onMove = (e: PointerEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const dx = e.clientX - drag.startPointerX;
      const dy = e.clientY - drag.startPointerY;
      // Tap-vs-drag threshold: ignore jitter so a tap still selects/opens.
      if (!movedRef.current) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        movedRef.current = true;
      }

      if (drag.mode === "move") {
        const next = clampToRef(
          drag.startX + toRef(dx, scale),
          drag.startY + toRef(dy, scale),
          { refW: REF_W, refH: REF_H, margin: CANVAS_PAD },
        );
        setLive({
          x: next.x,
          y: next.y,
          width: drag.startW,
          height: drag.startH,
          rotation: drag.startRotationDeg,
        });
        return;
      }

      if (drag.mode === "resize") {
        // Convert the pointer into the pin's local (unrotated) reference frame.
        const mxLocal = toRef(e.clientX - rect.left, scale) - drag.startX;
        const myLocal = toRef(e.clientY - rect.top, scale) - drag.startY;
        const r = (drag.startRotationDeg * Math.PI) / 180;
        const cos = Math.cos(-r);
        const sin = Math.sin(-r);
        const lx = cos * mxLocal - sin * myLocal;
        const ly = sin * mxLocal + cos * myLocal;
        // The bottom-right corner sits at (w/2, h/2) in local coords.
        // Maintain aspect ratio by scaling both axes uniformly along the diagonal.
        const startDiag = Math.hypot(drag.startW / 2, drag.startH / 2);
        const newDiag = Math.max(Math.hypot(lx, ly), 30);
        const factor = newDiag / startDiag;
        const nw = Math.max(MIN_PIN_W, drag.startW * factor);
        const nh = Math.max(MIN_PIN_H, drag.startH * factor);
        setLive({
          x: drag.startX,
          y: drag.startY,
          width: nw,
          height: nh,
          rotation: drag.startRotationDeg,
        });
        return;
      }

      // rotate: angle from the pin's on-screen center to the pointer, minus the start angle.
      const angleNow = Math.atan2(
        e.clientY - (rect.top + toScreen(drag.startY, scale)),
        e.clientX - (rect.left + toScreen(drag.startX, scale)),
      );
      const deltaDeg = ((angleNow - drag.startAngleRad) * 180) / Math.PI;
      let next = drag.startRotationDeg + deltaDeg;
      // Soft snap to 0/90/180/270 within 4° for a satisfying click into orthogonal.
      const snapTargets = [-360, -270, -180, -90, 0, 90, 180, 270, 360];
      for (const snap of snapTargets) {
        if (Math.abs(next - snap) < 4) {
          next = snap;
          break;
        }
      }
      setLive({
        x: drag.startX,
        y: drag.startY,
        width: drag.startW,
        height: drag.startH,
        rotation: next,
      });
    };

    const finish = (commit: boolean) => {
      const lt = liveRef.current;
      if (commit && movedRef.current && lt) {
        // Commit the live transform (reference space) to the model.
        void updateItem("inspiration", drag.id, {
          x: Math.round(lt.x),
          y: Math.round(lt.y),
          width: Math.round(lt.width),
          height: Math.round(lt.height),
          rotation: +lt.rotation.toFixed(2),
        });
      } else if (commit && !movedRef.current && drag.mode === "move" && drag.wasSelected) {
        // A tap (no movement) on an already-selected pin opens it — the touch
        // equivalent of desktop double-click.
        const pin = data.inspiration.find((p) => p.id === drag.id);
        if (pin) {
          if (pin.image) setLightbox(pin);
          else setEditing({ ...pin });
        }
      }
      setLive(null);
      setDrag(null);
    };

    const onUp = () => finish(true);
    const onCancel = () => finish(false);

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [drag, canvasW, data.inspiration, updateItem]);

  const newPinAtCenter = (): InspirationPin => ({
    id: uid("i"),
    color: "#f6d9d6",
    note: "",
    tag: defaultTag,
    x: Math.round(REF_W / 2),
    y: Math.round(REF_H / 2),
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
          <Button
            color="primary"
            iconLeading={I.plus}
            onClick={() => setEditColor({ id: uid("c"), name: "", hex: "#f6d9d6" })}
          >
            Add colour
          </Button>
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
                <Button
                  size="sm"
                  color="primary-destructive"
                  iconLeading={I.trash}
                  style={{ position: "absolute", top: 8, right: 8, opacity: 0.9 }}
                  onClick={(e: ReactMouseEvent) => {
                    e.stopPropagation();
                    confirm(`Remove ${c.name}?`, () => {
                      void removeItem("palette", c.id);
                    });
                  }}
                />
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
              Tap a pin to select it. Drag to move, corner to resize, top handle to rotate.
              Tap a selected pin to open it.
            </div>
          </div>
          <Button color="primary" iconLeading={I.plus} onClick={() => setEditing(newPinAtCenter())}>
            Add pin
          </Button>
        </div>

        <div
          ref={canvasRef}
          data-testid="board-canvas"
          onPointerDown={(e) => {
            // Tap/click on empty canvas deselects.
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
          style={{
            position: "relative",
            backgroundImage: `linear-gradient(135deg, var(--cream-2), var(--paper)),
              repeating-linear-gradient(0deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px),
              repeating-linear-gradient(90deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px)`,
            borderRadius: "var(--r-lg)",
            border: "1px solid var(--line)",
            height: toScreen(REF_H, s),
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
                data-testid={`pin-${pin.id}`}
                style={{
                  position: "absolute",
                  left: toScreen(t.x, s),
                  top: toScreen(t.y, s),
                  width: toScreen(t.width, s),
                  height: toScreen(t.height, s),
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
                  touchAction: "none",
                }}
                onPointerDown={(e) => startDrag(e, "move", pin, baseT)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(pin.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  openPin(pin);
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
                    {/* Toolbar (counter-rotated so buttons stay readable). Rendered
                        above the pin when it sits near the bottom edge, otherwise
                        overflow:hidden on the canvas would clip it out of reach. */}
                    {(() => {
                      const pinBottomOnScreen = toScreen(t.y, s) + toScreen(t.height, s) / 2;
                      const above =
                        pinBottomOnScreen + TOOLBAR_CLEARANCE > toScreen(REF_H, s);
                      return (
                        <div
                          data-testid="pin-toolbar"
                          data-placement={above ? "above" : "below"}
                          style={{
                            position: "absolute",
                            ...(above
                              ? { top: -(ROTATE_HANDLE_OFFSET + 64) }
                              : { bottom: -TOOLBAR_CLEARANCE }),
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
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="sm"
                            color="secondary"
                            iconLeading={I.edit}
                            aria-label="Edit pin"
                            onClick={(e: ReactMouseEvent) => {
                              e.stopPropagation();
                              setEditing({ ...pin });
                            }}
                          />
                          {pin.image && (
                            <Button
                              size="sm"
                              color="secondary"
                              iconLeading={expandIcon}
                              aria-label="View full size"
                              onClick={(e: ReactMouseEvent) => {
                                e.stopPropagation();
                                setLightbox(pin);
                              }}
                            />
                          )}
                          <Button
                            size="sm"
                            color="primary-destructive"
                            iconLeading={I.trash}
                            aria-label="Remove pin"
                            onClick={(e: ReactMouseEvent) => {
                              e.stopPropagation();
                              confirm("Remove pin?", () => {
                                void removeItem("inspiration", pin.id);
                              });
                            }}
                          />
                        </div>
                      );
                    })()}

                    {/* Rotate handle (top center, above pin) — finger-sized hit
                        area around a smaller visual knob. */}
                    <div
                      data-testid="rotate-handle"
                      onPointerDown={(e) => startDrag(e, "rotate", pin, baseT)}
                      title="Rotate"
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -(ROTATE_HANDLE_OFFSET - 9 + HANDLE_HIT / 2),
                        transform: "translateX(-50%)",
                        width: HANDLE_HIT,
                        height: HANDLE_HIT,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "grab",
                        touchAction: "none",
                        zIndex: 6,
                      }}
                    >
                      <div
                        style={{
                          width: HANDLE_VISUAL,
                          height: HANDLE_VISUAL,
                          borderRadius: "50%",
                          background: "var(--paper)",
                          border: "2px solid var(--rose)",
                          pointerEvents: "none",
                        }}
                      />
                    </div>
                    {/* Tether line from rotate handle to pin */}
                    <div
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -7,
                        width: 2,
                        height: 7,
                        background: "var(--rose)",
                        transform: "translateX(-50%)",
                        pointerEvents: "none",
                        opacity: 0.6,
                      }}
                    />
                    {/* Resize handle (bottom-right corner) — same oversized hit area. */}
                    <div
                      data-testid="resize-handle"
                      onPointerDown={(e) => startDrag(e, "resize", pin, baseT)}
                      title="Resize"
                      style={{
                        position: "absolute",
                        right: -HANDLE_HIT / 2,
                        bottom: -HANDLE_HIT / 2,
                        width: HANDLE_HIT,
                        height: HANDLE_HIT,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "nwse-resize",
                        touchAction: "none",
                        zIndex: 6,
                      }}
                    >
                      <div
                        style={{
                          width: HANDLE_VISUAL,
                          height: HANDLE_VISUAL,
                          borderRadius: 6,
                          background: "var(--paper)",
                          border: "2px solid var(--rose)",
                          pointerEvents: "none",
                        }}
                      />
                    </div>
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
              <Button
                color="secondary"
                onClick={() => {
                  setEditing(null);
                  setUploadError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                color="primary"
                onClick={() => {
                  void savePin();
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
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
                <Button
                  size="sm"
                  color="primary-destructive"
                  style={{ position: "absolute", top: 8, right: 8 }}
                  onClick={() => setEditing({ ...editing, image: undefined })}
                >
                  Remove image
                </Button>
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
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <Button
                    type="button"
                    size="sm"
                    color="secondary"
                    iconLeading={I.plus}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload photo
                  </Button>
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
                <Input
                  placeholder="https://…"
                  onBlur={(e) => {
                    const target = e.target as HTMLInputElement;
                    void handleImageUrl(target.value.trim());
                  }}
                />
                {uploadError && (
                  <div style={{ color: "var(--err)", fontSize: 12 }}>{uploadError}</div>
                )}
              </div>
            )}
          </div>

          <div className="field-row">
            <Input
              label="Swatch"
              type="color"
              value={editing.color}
              onChange={(v) => setEditing({ ...editing, color: v })}
            />
            <Input
              label="Event tag"
              value={editing.tag}
              onChange={(v) => setEditing({ ...editing, tag: v })}
            />
          </div>
          <TextArea
            label="Note"
            value={editing.note}
            onChange={(v) => setEditing({ ...editing, note: v })}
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
              <Button color="secondary" onClick={() => setEditColor(null)}>Cancel</Button>
              <Button color="primary" onClick={() => { void saveColor(); }}>Save</Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="Name"
              value={editColor.name}
              onChange={(v) => setEditColor({ ...editColor, name: v })}
            />
            <div className="field-row">
              <Input
                label="Hex"
                type="color"
                value={editColor.hex}
                onChange={(v) => setEditColor({ ...editColor, hex: v })}
              />
              <Input
                label="Hex code"
                value={editColor.hex}
                onChange={(v) => setEditColor({ ...editColor, hex: v })}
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
              <Button
                color="secondary"
                iconLeading={I.edit}
                onClick={() => {
                  setEditing({ ...lightbox });
                  setLightbox(null);
                }}
              >
                Edit
              </Button>
              <Button color="secondary" onClick={() => setLightbox(null)}>
                Close
              </Button>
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
