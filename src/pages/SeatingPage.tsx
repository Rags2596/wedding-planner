import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { PageHead } from "../components/PageHead";
import { StatMini } from "../components/StatCards";
import type { Guest, SeatingTable, TableShape } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";
import { useResizeObserver } from "../hooks/use-resize-observer";
import { canvasScale, clampToRef, toRef, toScreen } from "../utils/canvasScale";

/** Reference coordinate space tables are stored in (desktop-sized canvas). */
const REF_W = 880;
const REF_H = 620;
const CLAMP_BOX = { refW: REF_W, refH: REF_H, margin: 40 };
/** Screen-px movement below this is treated as a tap, not a drag. */
const DRAG_THRESHOLD = 6;

const TEMPLATES: Record<"rounds" | "banquet", SeatingTable[]> = {
  rounds: [
    { id: 1, label: "Head table", shape: "long", seats: 6, x: 440, y: 60 },
    { id: 2, label: "Family 1", shape: "round", seats: 8, x: 180, y: 200 },
    { id: 3, label: "Family 2", shape: "round", seats: 8, x: 440, y: 200 },
    { id: 4, label: "Family 3", shape: "round", seats: 8, x: 700, y: 200 },
    { id: 5, label: "Friends 1", shape: "round", seats: 8, x: 180, y: 400 },
    { id: 6, label: "Friends 2", shape: "round", seats: 8, x: 440, y: 400 },
    { id: 7, label: "Friends 3", shape: "round", seats: 8, x: 700, y: 400 },
  ],
  banquet: [
    { id: 1, label: "Head table", shape: "long", seats: 8, x: 440, y: 60 },
    { id: 2, label: "Guest row 1", shape: "long", seats: 12, x: 240, y: 200 },
    { id: 3, label: "Guest row 2", shape: "long", seats: 12, x: 640, y: 200 },
    { id: 4, label: "Guest row 3", shape: "long", seats: 12, x: 240, y: 340 },
    { id: 5, label: "Guest row 4", shape: "long", seats: 12, x: 640, y: 340 },
  ],
};

/** In-flight pointer drag for a table; positions are in reference space. */
interface TableDrag {
  id: number;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  moved: boolean;
  x: number;
  y: number;
}

export function SeatingPage() {
  const { data, addItem, updateItem, removeItem, replaceCollection } = useWedding();
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [dragGuest, setDragGuest] = useState<Guest | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [confirm, confirmNode] = useConfirm();

  // Floor-plan scaling: measure the canvas and map reference coords to it.
  const [canvasW, setCanvasW] = useState(REF_W);
  const measure = useCallback(() => {
    const el = canvasRef.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width;
    if (w > 0) setCanvasW(w);
  }, []);
  useLayoutEffect(() => {
    measure();
  }, [measure]);
  useResizeObserver({ ref: canvasRef, onResize: measure });
  const s = canvasScale(REF_W, canvasW);

  // Table dragging (pointer events — works for mouse, touch and pen).
  const tableDrag = useRef<TableDrag | null>(null);
  const [dragPos, setDragPos] = useState<{ id: number; x: number; y: number } | null>(null);

  // Tap-to-assign: an unseated guest "armed" for the next table tap.
  const [tapGuestId, setTapGuestId] = useState<string | null>(null);
  // Add-guest picker in the selected-table panel.
  const [pickGuestId, setPickGuestId] = useState("");

  const attending = data.guests.filter((g) => g.rsvp === "yes");
  const seated = attending.filter((g) => g.table != null);
  const unseated = attending.filter((g) => g.table == null);
  const tapGuest = unseated.find((g) => g.id === tapGuestId) ?? null;
  const pickGuest = unseated.some((g) => g.id === pickGuestId)
    ? pickGuestId
    : (unseated[0]?.id ?? "");

  const assignGuest = (guestId: string, tableId: number | null) =>
    updateItem("guests", guestId, { table: tableId });

  const onTablePointerDown = (e: React.PointerEvent<HTMLDivElement>, table: SeatingTable) => {
    const pos = clampToRef(table.x, table.y, CLAMP_BOX);
    tableDrag.current = {
      id: table.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
      x: pos.x,
      y: pos.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onTablePointerMove = (e: React.PointerEvent<HTMLDivElement>, table: SeatingTable) => {
    const d = tableDrag.current;
    if (!d || d.id !== table.id) return;
    const dx = e.clientX - d.startClientX;
    const dy = e.clientY - d.startClientY;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    d.moved = true;
    const next = clampToRef(d.origX + toRef(dx, s), d.origY + toRef(dy, s), CLAMP_BOX);
    d.x = next.x;
    d.y = next.y;
    setDragPos({ id: table.id, x: next.x, y: next.y });
  };

  const onTablePointerUp = (table: SeatingTable) => {
    const d = tableDrag.current;
    if (!d || d.id !== table.id) return;
    tableDrag.current = null;
    setDragPos(null);
    if (d.moved) {
      // Persist once, at the end of the drag.
      void updateItem("tables", table.id, { x: d.x, y: d.y });
    } else if (tapGuest) {
      void assignGuest(tapGuest.id, table.id);
      setTapGuestId(null);
    } else {
      setSelectedTable(table.id);
    }
  };

  const onTablePointerCancel = (table: SeatingTable) => {
    const d = tableDrag.current;
    if (!d || d.id !== table.id) return;
    tableDrag.current = null;
    setDragPos(null);
  };

  const toggleTapGuest = (id: string) => setTapGuestId((cur) => (cur === id ? null : id));

  const addTable = async (shape: TableShape) => {
    const id = Math.max(0, ...data.tables.map((t) => t.id)) + 1;
    await addItem("tables", {
      id,
      label: `Table ${id}`,
      shape,
      seats: 8,
      x: REF_W / 2,
      y: REF_H / 2,
    });
  };

  const applyTemplate = async (kind: "rounds" | "banquet") => {
    await replaceCollection("tables", TEMPLATES[kind]);
    await Promise.all(
      data.guests
        .filter((g) => g.table != null)
        .map((g) => updateItem("guests", g.id, { table: null })),
    );
  };

  const confirmTemplate = (kind: "rounds" | "banquet") => {
    confirm("This will replace all tables and un-seat everyone. Continue?", () => {
      void applyTemplate(kind);
    });
  };

  const selectedTableData =
    selectedTable != null ? (data.tables.find((t) => t.id === selectedTable) ?? null) : null;
  const selectedTableGuests = selectedTableData
    ? attending.filter((g) => g.table === selectedTable)
    : [];

  return (
    <div>
      <PageHead
        eyebrow="Who sits where"
        title="Seating"
        sub="Tap a guest, then tap a table — or drag and drop. Round for intimate, long for grand."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" color="secondary" onClick={() => confirmTemplate("rounds")}>
              Rounds template
            </Button>
            <Button size="sm" color="secondary" onClick={() => confirmTemplate("banquet")}>
              Banquet template
            </Button>
            <Button
              size="sm"
              color="primary"
              iconLeading={I.plus}
              onClick={() => void addTable("round")}
            >
              Round
            </Button>
            <Button
              size="sm"
              color="primary"
              iconLeading={I.plus}
              onClick={() => void addTable("long")}
            >
              Long
            </Button>
          </div>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 20 }}>
        <StatMini label="Attending" val={attending.length} />
        <StatMini label="Seated" val={seated.length} />
        <StatMini label="Unseated" val={unseated.length} highlight={unseated.length > 0} />
        <StatMini label="Tables" val={data.tables.length} />
      </div>

      <div className="row" style={{ gap: 20 }}>
        <div style={{ flex: 1 }}>
          <div
            ref={canvasRef}
            data-testid="seating-canvas"
            style={{
              position: "relative",
              backgroundImage: `linear-gradient(135deg, var(--cream-2), var(--paper)),
                repeating-linear-gradient(0deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px),
                repeating-linear-gradient(90deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px)`,
              borderRadius: "var(--r-lg)",
              border: "1px solid var(--line)",
              height: toScreen(REF_H, s),
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 12,
                left: 18,
                fontFamily: "var(--serif)",
                fontStyle: "italic",
                fontSize: 14,
                color: "var(--ink-muted)",
              }}
            >
              ↑ Stage
            </div>
            {data.tables.map((t) => {
              const guestsHere = attending.filter((g) => g.table === t.id);
              const isRound = t.shape === "round";
              const w = (isRound ? 100 : 180) * s;
              const h = (isRound ? 100 : 60) * s;
              const full = guestsHere.length >= t.seats;
              const dragging = dragPos?.id === t.id;
              const pos = dragging ? dragPos : clampToRef(t.x, t.y, CLAMP_BOX);
              return (
                <div
                  key={t.id}
                  data-testid={`seating-table-${t.id}`}
                  onPointerDown={(e) => onTablePointerDown(e, t)}
                  onPointerMove={(e) => onTablePointerMove(e, t)}
                  onPointerUp={() => onTablePointerUp(t)}
                  onPointerCancel={() => onTablePointerCancel(t)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragGuest) {
                      void assignGuest(dragGuest.id, t.id);
                      setDragGuest(null);
                    }
                  }}
                  style={{
                    position: "absolute",
                    left: toScreen(pos.x, s) - w / 2,
                    top: toScreen(pos.y, s) - h / 2,
                    width: w,
                    height: h,
                    background:
                      selectedTable === t.id
                        ? "var(--blush)"
                        : full
                          ? "var(--sage)"
                          : "var(--paper)",
                    border: "2px solid " + (selectedTable === t.id ? "var(--rose)" : "var(--line)"),
                    borderRadius: isRound ? "50%" : 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: dragging ? "grabbing" : "grab",
                    boxShadow: "var(--shadow-sm)",
                    userSelect: "none",
                    touchAction: "none",
                    transition: dragging ? "none" : "background 0.15s, border 0.15s",
                  }}
                >
                  <div style={{ textAlign: "center", pointerEvents: "none" }}>
                    <div style={{ fontSize: Math.max(8, 12 * s), fontWeight: 500 }}>{t.label}</div>
                    <div style={{ fontSize: Math.max(7, 10.5 * s), color: "var(--ink-muted)" }}>
                      {guestsHere.length}/{t.seats}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="w-full lg:w-80"
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {selectedTableData ? (
            <div className="card">
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}
              >
                <div>
                  <div className="eyebrow">Selected</div>
                  <div
                    style={{
                      fontFamily: "var(--serif)",
                      fontSize: 20,
                      fontStyle: "italic",
                      marginTop: 4,
                    }}
                  >
                    {selectedTableData.label}
                  </div>
                  <div style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                    {selectedTableData.shape === "round" ? "Round" : "Long"} ·{" "}
                    {selectedTableGuests.length}/{selectedTableData.seats} seats
                  </div>
                </div>
                <Button
                  size="sm"
                  color="tertiary"
                  iconLeading={I.x}
                  onClick={() => setSelectedTable(null)}
                />
              </div>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
                <Input
                  label="Table name"
                  value={selectedTableData.label}
                  onChange={(v) =>
                    void updateItem("tables", selectedTableData.id, { label: v })
                  }
                />
                <div className="field-row">
                  <NativeSelect
                    label="Shape"
                    value={selectedTableData.shape}
                    onChange={(e) =>
                      void updateItem("tables", selectedTableData.id, {
                        shape: e.target.value as TableShape,
                      })
                    }
                    options={[
                      { label: "Round", value: "round" },
                      { label: "Long", value: "long" },
                    ]}
                  />
                  <Input
                    label="Seats"
                    type="text"
                    inputMode="numeric"
                    value={String(selectedTableData.seats)}
                    onChange={(v) =>
                      void updateItem("tables", selectedTableData.id, {
                        seats: Number(v) || 0,
                      })
                    }
                  />
                </div>
              </div>
              <div style={{ marginTop: 14 }}>
                <div className="eyebrow" style={{ marginBottom: 6 }}>
                  Seated here
                </div>
                {selectedTableGuests.length === 0 && (
                  <div style={{ color: "var(--ink-muted)", fontSize: 13, fontStyle: "italic" }}>
                    No one seated here yet.
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {selectedTableGuests.map((g) => (
                    <div
                      key={g.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "6px 10px",
                        background: "var(--cream-2)",
                        borderRadius: 8,
                      }}
                    >
                      <span style={{ flex: 1, fontSize: 13 }}>{g.name}</span>
                      <span className="chip" style={{ fontSize: 10 }}>
                        {g.side}
                      </span>
                      <Button
                        size="sm"
                        color="tertiary-destructive"
                        iconLeading={I.x}
                        onClick={() => void assignGuest(g.id, null)}
                      />
                    </div>
                  ))}
                </div>
                {unseated.length > 0 && (
                  <div
                    style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "flex-end" }}
                  >
                    <NativeSelect
                      label="Add guest"
                      size="sm"
                      value={pickGuest}
                      onChange={(e) => setPickGuestId(e.target.value)}
                      options={unseated.map((g) => ({ label: g.name, value: g.id }))}
                    />
                    <Button
                      size="sm"
                      color="secondary"
                      iconLeading={I.plus}
                      onClick={() => {
                        if (pickGuest) void assignGuest(pickGuest, selectedTableData.id);
                      }}
                    >
                      Add to table
                    </Button>
                  </div>
                )}
              </div>
              <Button
                size="sm"
                color="primary-destructive"
                iconLeading={I.trash}
                className="mt-3.5"
                onClick={() => {
                  const table = selectedTableData;
                  confirm(`Remove ${table.label}?`, () => {
                    void (async () => {
                      await Promise.all(
                        data.guests
                          .filter((g) => g.table === table.id)
                          .map((g) => assignGuest(g.id, null)),
                      );
                      await removeItem("tables", table.id);
                      setSelectedTable(null);
                    })();
                  });
                }}
              >
                Remove table
              </Button>
            </div>
          ) : (
            <div className="card" style={{ color: "var(--ink-muted)", fontSize: 13 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                Tip
              </div>
              Select a table to see &amp; edit its seats. Drag a table to reposition it on the
              floor plan.
            </div>
          )}

          <div
            className="card"
            style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragGuest) {
                void assignGuest(dragGuest.id, null);
                setDragGuest(null);
              }
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div className="eyebrow">Unseated · {unseated.length}</div>
            </div>
            {tapGuest && (
              <div
                style={{
                  marginTop: 8,
                  padding: "6px 10px",
                  background: "var(--blush)",
                  borderRadius: 8,
                  fontSize: 12.5,
                  color: "var(--ink)",
                }}
              >
                {tapGuest.name} selected — now tap a table to seat them.
              </div>
            )}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 4,
                marginTop: 8,
              }}
            >
              {unseated.map((g) => (
                <div
                  key={g.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={tapGuest?.id === g.id}
                  draggable
                  onDragStart={() => setDragGuest(g)}
                  onDragEnd={() => setDragGuest(null)}
                  onClick={() => toggleTapGuest(g.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleTapGuest(g.id);
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "7px 10px",
                    background: tapGuest?.id === g.id ? "var(--blush)" : "var(--cream-2)",
                    border:
                      "1.5px solid " + (tapGuest?.id === g.id ? "var(--rose)" : "transparent"),
                    borderRadius: 8,
                    cursor: "grab",
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: "var(--ink-muted)" }}>{I.drag}</span>
                  <span style={{ flex: 1 }}>
                    {g.name}
                    {g.plusOne && " +1"}
                  </span>
                  <span className="chip" style={{ fontSize: 10 }}>
                    {g.side}
                  </span>
                </div>
              ))}
              {unseated.length === 0 && (
                <div
                  style={{
                    color: "var(--ink-muted)",
                    fontSize: 13,
                    fontStyle: "italic",
                    textAlign: "center",
                    padding: 20,
                  }}
                >
                  Everyone's seated ✨
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {confirmNode}
    </div>
  );
}
