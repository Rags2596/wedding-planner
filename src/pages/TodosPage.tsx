import { useState, type MouseEvent } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import type { Owner, Todo } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";
import { Checkbox } from "@/components/base/checkbox/checkbox";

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
        sub="Grouped by how far out we are. Tick things off as the day gets closer."
        actions={
          <Button size="sm" color="primary" iconLeading={I.plus} onClick={() => setEditing(emptyTodo())}>
            Add task
          </Button>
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
              <Button
                key={o}
                size="sm"
                color={filter === o ? "primary" : "secondary"}
                onClick={() => setFilter(o)}
              >
                {o}
              </Button>
            ))}
          </div>
        </div>
        <div className="progress" style={{ marginTop: 14 }}>
          <div
            className="progress-fill ok"
            style={{
              width: data.todos.length > 0 ? (done / data.todos.length) * 100 + "%" : "0%",
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:overflow-x-auto md:pb-3">
        {BUCKETS.map((b) => {
          const items = filtered.filter((t) => t.bucket === b);
          return (
            <div key={b} className="flex flex-col gap-2 md:min-w-[280px] md:flex-[1_0_280px]">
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
                        aria-label={`Mark "${t.title}" as ${t.done ? "not done" : "done"}`}
                        // p-3 + -m-3 = >=44px tap target around the 20px visual circle
                        className="-m-3 flex shrink-0 cursor-pointer items-center justify-center p-3"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(t.id);
                        }}
                      >
                        <span
                          aria-hidden="true"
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
                          }}
                        >
                          {t.done && I.check}
                        </span>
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
                      <Button
                        size="sm"
                        color="tertiary-destructive"
                        iconLeading={I.trash}
                        aria-label={`Delete "${t.title}"`}
                        onClick={(e: MouseEvent<HTMLButtonElement>) => {
                          e.stopPropagation();
                          confirm(`Remove "${t.title}"?`, () => {
                            void removeItem("todos", t.id);
                          });
                        }}
                      />
                    </div>
                  </div>
                ))}
                <Button
                  size="sm"
                  color="tertiary"
                  iconLeading={I.plus}
                  onClick={() => setEditing(emptyTodo(b))}
                  className="mt-1 justify-start"
                >
                  Add
                </Button>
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
              <Button color="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                color="primary"
                onClick={() => {
                  void save();
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="Task"
              value={editing.title}
              onChange={(v) => setEditing({ ...editing, title: v })}
              autoFocus
            />
            <div className="field-row">
              <NativeSelect
                label="When"
                value={editing.bucket}
                onChange={(e) => setEditing({ ...editing, bucket: e.target.value })}
                options={BUCKETS.map((b) => ({ label: b, value: b }))}
              />
              <NativeSelect
                label="Owner"
                value={editing.owner}
                onChange={(e) => setEditing({ ...editing, owner: e.target.value })}
                options={OWNERS.map((o) => ({ label: o, value: o }))}
              />
            </div>
            <Checkbox
              label="Done"
              isSelected={editing.done}
              onChange={(v) => setEditing({ ...editing, done: v })}
            />
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
