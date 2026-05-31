import { useEffect, useRef, useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { PageHead } from "../components/PageHead";
import { StatMini } from "../components/StatCards";
import type { Guest, SeatingTable, TableShape } from "../data/types";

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

export function SeatingPage() {
  const { data, addItem, updateItem, removeItem, replaceCollection } = useWedding();
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [dragGuest, setDragGuest] = useState<Guest | null>(null);
  const [dragTable, setDragTable] = useState<{ id: number; offX: number; offY: number } | null>(
    null,
  );
  const canvasRef = useRef<HTMLDivElement>(null);
  const [confirm, confirmNode] = useConfirm();

  const attending = data.guests.filter((g) => g.rsvp === "yes");
  const seated = attending.filter((g) => g.table != null);
  const unseated = attending.filter((g) => g.table == null);

  const assignGuest = (guestId: string, tableId: number | null) =>
    updateItem("guests", guestId, { table: tableId });

  const onTableMouseDown = (e: React.MouseEvent, table: SeatingTable) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setDragTable({
      id: table.id,
      offX: e.clientX - rect.left - table.x,
      offY: e.clientY - rect.top - table.y,
    });
    e.preventDefault();
  };

  useEffect(() => {
    if (!dragTable) return;
    const onMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const x = Math.max(60, Math.min(rect.width - 60, e.clientX - rect.left - dragTable.offX));
      const y = Math.max(60, Math.min(rect.height - 60, e.clientY - rect.top - dragTable.offY));
      void updateItem("tables", dragTable.id, { x, y });
    };
    const onUp = () => setDragTable(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragTable, updateItem]);

  const addTable = async (shape: TableShape) => {
    const id = Math.max(0, ...data.tables.map((t) => t.id)) + 1;
    await addItem("tables", { id, label: `Table ${id}`, shape, seats: 8, x: 400, y: 250 });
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
        sub="Drag guests onto tables. Move tables on the floor plan. Round for intimate, long for grand."
        actions={
          <>
            <button className="btn" onClick={() => confirmTemplate("rounds")}>
              Rounds template
            </button>
            <button className="btn" onClick={() => confirmTemplate("banquet")}>
              Banquet template
            </button>
            <button className="btn btn-primary" onClick={() => void addTable("round")}>
              {I.plus} Round
            </button>
            <button className="btn btn-primary" onClick={() => void addTable("long")}>
              {I.plus} Long
            </button>
          </>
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
            style={{
              position: "relative",
              backgroundImage: `linear-gradient(135deg, var(--cream-2), var(--paper)),
                repeating-linear-gradient(0deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px),
                repeating-linear-gradient(90deg, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent 40px)`,
              borderRadius: "var(--r-lg)",
              border: "1px solid var(--line)",
              height: 620,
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
              const w = isRound ? 100 : 180;
              const h = isRound ? 100 : 60;
              const full = guestsHere.length >= t.seats;
              return (
                <div
                  key={t.id}
                  onMouseDown={(e) => onTableMouseDown(e, t)}
                  onClick={() => setSelectedTable(t.id)}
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
                    left: t.x - w / 2,
                    top: t.y - h / 2,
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
                    cursor: dragTable?.id === t.id ? "grabbing" : "grab",
                    boxShadow: "var(--shadow-sm)",
                    userSelect: "none",
                    transition:
                      dragTable?.id === t.id ? "none" : "background 0.15s, border 0.15s",
                  }}
                >
                  <div style={{ textAlign: "center", pointerEvents: "none" }}>
                    <div style={{ fontSize: 12, fontWeight: 500 }}>{t.label}</div>
                    <div style={{ fontSize: 10.5, color: "var(--ink-muted)" }}>
                      {guestsHere.length}/{t.seats}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ width: 320, display: "flex", flexDirection: "column", gap: 16 }}>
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
                <button className="btn btn-icon" onClick={() => setSelectedTable(null)}>
                  {I.x}
                </button>
              </div>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 6 }}>
                <input
                  className="input"
                  value={selectedTableData.label}
                  onChange={(e) =>
                    void updateItem("tables", selectedTableData.id, { label: e.target.value })
                  }
                />
                <div className="field-row">
                  <select
                    className="select"
                    value={selectedTableData.shape}
                    onChange={(e) =>
                      void updateItem("tables", selectedTableData.id, {
                        shape: e.target.value as TableShape,
                      })
                    }
                  >
                    <option value="round">Round</option>
                    <option value="long">Long</option>
                  </select>
                  <input
                    className="input"
                    type="number"
                    value={selectedTableData.seats}
                    onChange={(e) =>
                      void updateItem("tables", selectedTableData.id, {
                        seats: +e.target.value,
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
                    Drop guests from the list →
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
                      <button
                        className="btn btn-sm btn-danger"
                        style={{ padding: "2px 6px" }}
                        onClick={() => void assignGuest(g.id, null)}
                      >
                        {I.x}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <button
                className="btn btn-danger btn-sm"
                style={{ marginTop: 14 }}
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
                {I.trash} Remove table
              </button>
            </div>
          ) : (
            <div className="card" style={{ color: "var(--ink-muted)", fontSize: 13 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                Tip
              </div>
              Click a table to see &amp; edit its seats. Drag the table body to reposition on the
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
                  draggable
                  onDragStart={() => setDragGuest(g)}
                  onDragEnd={() => setDragGuest(null)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "7px 10px",
                    background: "var(--cream-2)",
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
