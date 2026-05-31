import { useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import type { Owner, Todo } from "../data/types";

const BUCKETS = [
  "12+ months",
  "9–12 months",
  "6–9 months",
  "3–6 months",
  "1–3 months",
  "2–4 weeks",
  "Week of",
];

function emptyTodo(bucket?: string): Todo {
  return {
    id: uid("t"),
    title: "",
    bucket: bucket ?? "12+ months",
    done: false,
    owner: "Both",
  };
}

export function TodosPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<Todo | null>(null);
  const [filter, setFilter] = useState<"all" | Owner>("all");
  const [confirm, confirmNode] = useConfirm();

  const OWNERS: Owner[] = ["Both", data.couple.partnerA, data.couple.partnerB].filter(
    (o): o is string => !!o && o.trim() !== "",
  );

  const save = async () => {
    if (!editing) return;
    const exists = data.todos.some((t) => t.id === editing.id);
    if (exists) await updateItem("todos", editing.id, editing);
    else await addItem("todos", editing);
    setEditing(null);
  };

  const toggle = (id: string) => {
    const t = data.todos.find((x) => x.id === id);
    if (!t) return;
    void updateItem("todos", id, { done: !t.done });
  };

  const filtered = filter === "all" ? data.todos : data.todos.filter((t) => t.owner === filter);
  const done = data.todos.filter((t) => t.done).length;

  return (
    <div>
      <PageHead
        eyebrow="The list that grows shorter"
        title="To-do"
        sub="Grouped by how far out we are. Tick things off, drag as the day gets closer."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing(emptyTodo())}>
            {I.plus} Add task
          </button>
        }
      />

      <div className="card" style={{ marginBottom: 24 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ fontFamily: "var(--serif)", fontSize: 32, fontStyle: "italic" }}>
              {done}/{data.todos.length}
            </div>
            <div style={{ color: "var(--ink-soft)" }}>
              tasks complete · {data.todos.length - done} to go
            </div>
          </div>
          <div className="row-wrap">
            <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>FILTER:</span>
            {(["all", ...OWNERS] as const).map((o) => (
              <button
                key={o}
                className={"btn btn-sm" + (filter === o ? " btn-primary" : "")}
                onClick={() => setFilter(o)}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
        <div className="progress" style={{ marginTop: 14 }}>
          <div
            className="progress-fill ok"
            style={{ width: (done / data.todos.length) * 100 + "%" }}
          />
        </div>
      </div>

      <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 12 }}>
        {BUCKETS.map((b) => {
          const items = filtered.filter((t) => t.bucket === b);
          return (
            <div
              key={b}
              style={{
                minWidth: 280,
                flex: "1 0 280px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 8px",
                }}
              >
                <div className="eyebrow">{b}</div>
                <span className="chip">{items.length}</span>
              </div>
              <div
                style={{
                  background: "var(--cream-2)",
                  borderRadius: 16,
                  padding: 10,
                  minHeight: 100,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {items.map((t) => (
                  <div
                    key={t.id}
                    className="card"
                    style={{
                      padding: "12px 14px",
                      background: t.done ? "var(--cream)" : "var(--paper)",
                      opacity: t.done ? 0.65 : 1,
                      cursor: "pointer",
                    }}
                    onClick={() => setEditing({ ...t })}
                  >
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(t.id);
                        }}
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 6,
                          border: "1.5px solid " + (t.done ? "var(--ok)" : "var(--line)"),
                          background: t.done ? "var(--ok)" : "transparent",
                          color: "white",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          marginTop: 1,
                        }}
                      >
                        {t.done && I.check}
                      </button>
                      <div
                        style={{
                          flex: 1,
                          fontSize: 13.5,
                          textDecoration: t.done ? "line-through" : "none",
                        }}
                      >
                        {t.title}
                      </div>
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span className="chip chip-blush" style={{ fontSize: 10.5 }}>
                        {t.owner}
                      </span>
                      <button
                        className="btn btn-sm btn-danger"
                        style={{ padding: "3px 7px" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          confirm(`Remove "${t.title}"?`, () => {
                            void removeItem("todos", t.id);
                          });
                        }}
                      >
                        {I.trash}
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditing(emptyTodo(b))}
                  style={{ marginTop: 4 }}
                >
                  {I.plus} Add
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.todos.some((t) => t.id === editing.id) ? "Edit task" : "Add task"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Task</label>
            <input
              className="input"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              autoFocus
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">When</label>
              <select
                className="select"
                value={editing.bucket}
                onChange={(e) => setEditing({ ...editing, bucket: e.target.value })}
              >
                {BUCKETS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">Owner</label>
              <select
                className="select"
                value={editing.owner}
                onChange={(e) => setEditing({ ...editing, owner: e.target.value })}
              >
                {OWNERS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
            <input
              type="checkbox"
              checked={editing.done}
              onChange={(e) => setEditing({ ...editing, done: e.target.checked })}
            />{" "}
            Done
          </label>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
