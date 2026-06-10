import { useState, type CSSProperties, type MouseEvent } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { formatMoney } from "../utils/format";
import { uid } from "../utils/ids";
import type { BudgetLine, PaymentStatus } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";

const STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: "not-started", label: "Not started" },
  { value: "quote-received", label: "Quote received" },
  { value: "negotiating", label: "Negotiating" },
  { value: "booked", label: "Booked" },
  { value: "deposit-paid", label: "Deposit paid" },
  { value: "paid", label: "Paid in full" },
  { value: "reserved", label: "Reserved" },
];

const CHART_COLORS = [
  "#f6d9d6", "#cfe0ee", "#f7ecc6", "#d4ddc7", "#dcd4e4", "#e8b4ae", "#a8c6dc",
  "#eed894", "#c4c9a8", "#b8a8c8", "#f0c0a8", "#d0d0d0", "#e8d5b8", "#b8c5a6",
];

const th: CSSProperties = { textAlign: "left", padding: "12px 16px", fontWeight: 500 };
const td: CSSProperties = { padding: "12px 16px", fontSize: 13.5, verticalAlign: "middle" };

/** Percentage width clamped to [0, 100]; safe when `whole` is 0 (no NaN/Infinity). */
function pctWidth(part: number, whole: number): string {
  if (!whole) return "0%";
  return Math.min(100, Math.max(0, (part / whole) * 100)) + "%";
}

function emptyLine(): BudgetLine {
  return {
    id: uid("b"),
    category: "",
    vendor: "",
    estimated: 0,
    actual: 0,
    paid: 0,
    status: "not-started",
  };
}

export function BudgetPage() {
  const { data, setTopLevel, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<BudgetLine | null>(null);
  const [editTotal, setEditTotal] = useState(false);
  const [confirm, confirmNode] = useConfirm();

  const totalEst = data.budget.reduce((s, b) => s + (b.estimated || 0), 0);
  const totalActual = data.budget.reduce((s, b) => s + (b.actual || 0), 0);
  const totalPaid = data.budget.reduce((s, b) => s + (b.paid || 0), 0);
  const remaining = data.budgetTotal - totalActual;

  const save = async () => {
    if (!editing) return;
    const exists = data.budget.some((b) => b.id === editing.id);
    if (exists) await updateItem("budget", editing.id, editing);
    else await addItem("budget", editing);
    setEditing(null);
  };

  return (
    <div>
      <PageHead
        eyebrow="Every dollar, counted"
        title="Budget"
        sub="Set the ceiling, track estimates vs. actuals, and see what's already paid."
        actions={
          <Button color="primary" iconLeading={I.plus} onClick={() => setEditing(emptyLine())}>
            Add line
          </Button>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Total budget</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <div style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic" }}>
              {formatMoney(data.budgetTotal)}
            </div>
            <Button size="sm" color="secondary" onClick={() => setEditTotal(true)}>
              Edit
            </Button>
          </div>
        </div>
        <div className="card">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Estimated spend</div>
          <div style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic" }}>
            {formatMoney(totalEst)}
          </div>
          <div
            style={{
              color: totalEst > data.budgetTotal ? "var(--err)" : "var(--ink-muted)",
              fontSize: 12.5,
              marginTop: 4,
            }}
          >
            {totalEst > data.budgetTotal
              ? `${formatMoney(totalEst - data.budgetTotal)} over`
              : `${formatMoney(data.budgetTotal - totalEst)} headroom`}
          </div>
        </div>
        <div className="card">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Paid so far</div>
          <div style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic" }}>
            {formatMoney(totalPaid)}
          </div>
          <div className="progress" style={{ marginTop: 10 }}>
            <div
              className="progress-fill ok"
              style={{ width: pctWidth(totalPaid, data.budgetTotal) }}
            />
          </div>
        </div>
        <div className="card">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Remaining</div>
          <div
            style={{
              fontFamily: "var(--serif)",
              fontSize: 28,
              fontStyle: "italic",
              color: remaining < 0 ? "var(--err)" : "var(--ink)",
            }}
          >
            {formatMoney(remaining)}
          </div>
          <div style={{ color: "var(--ink-muted)", fontSize: 12.5, marginTop: 4 }}>
            of {formatMoney(data.budgetTotal)} total
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">By category</div>
        <div className="card-sub">Proportion of the estimated spend</div>
        <div
          style={{
            display: "flex",
            height: 14,
            borderRadius: 999,
            overflow: "hidden",
            background: "var(--cream-2)",
            marginTop: 14,
          }}
        >
          {data.budget.map((b, i) => (
            <div
              key={b.id}
              style={{ flex: b.estimated || 0, background: CHART_COLORS[i % CHART_COLORS.length] }}
              title={`${b.category}: ${formatMoney(b.estimated)}`}
            />
          ))}
        </div>
        <div
          data-testid="budget-legend"
          style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", marginTop: 12 }}
        >
          {data.budget.map((b, i) => (
            <div
              key={b.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 12.5,
                color: "var(--ink-soft)",
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  flexShrink: 0,
                  background: CHART_COLORS[i % CHART_COLORS.length],
                }}
              />
              <span>{b.category}</span>
              <span className="mono" style={{ color: "var(--ink-muted)" }}>
                {formatMoney(b.estimated)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="card-flush">
        <div className="overflow-x-auto">
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
          <thead>
            <tr
              style={{
                background: "var(--cream-2)",
                fontSize: 11.5,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--ink-muted)",
              }}
            >
              <th style={th}>Category</th>
              <th style={th}>Vendor</th>
              <th style={{ ...th, textAlign: "right" }}>Estimated</th>
              <th style={{ ...th, textAlign: "right" }}>Actual</th>
              <th style={{ ...th, textAlign: "right" }}>Paid</th>
              <th style={th}>Status</th>
              <th style={th}></th>
            </tr>
          </thead>
          <tbody>
            {data.budget.map((b) => (
              <tr
                key={b.id}
                style={{ borderTop: "1px solid var(--line-soft)", cursor: "pointer" }}
                onClick={() => setEditing({ ...b })}
              >
                <td style={td}><strong style={{ fontWeight: 500 }}>{b.category}</strong></td>
                <td style={{ ...td, color: "var(--ink-soft)" }}>{b.vendor}</td>
                <td style={{ ...td, textAlign: "right" }} className="mono">
                  {formatMoney(b.estimated)}
                </td>
                <td style={{ ...td, textAlign: "right" }} className="mono">
                  {b.actual ? formatMoney(b.actual) : "—"}
                </td>
                <td style={{ ...td, textAlign: "right" }} className="mono">
                  {b.paid ? formatMoney(b.paid) : "—"}
                </td>
                <td style={td}>
                  <StatusChip status={b.status} />
                </td>
                <td style={{ ...td, textAlign: "right" }}>
                  <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                    <Button
                      size="sm"
                      color="secondary"
                      iconLeading={I.edit}
                      onClick={(e: MouseEvent) => {
                        e.stopPropagation();
                        setEditing({ ...b });
                      }}
                    />
                    <Button
                      size="sm"
                      color="primary-destructive"
                      iconLeading={I.trash}
                      onClick={(e: MouseEvent) => {
                        e.stopPropagation();
                        confirm(`Remove ${b.category}?`, () => {
                          void removeItem("budget", b.id);
                        });
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ background: "var(--cream-2)", fontWeight: 500 }}>
              <td style={td} colSpan={2}>Totals</td>
              <td style={{ ...td, textAlign: "right" }} className="mono">
                {formatMoney(totalEst)}
              </td>
              <td style={{ ...td, textAlign: "right" }} className="mono">
                {formatMoney(totalActual)}
              </td>
              <td style={{ ...td, textAlign: "right" }} className="mono">
                {formatMoney(totalPaid)}
              </td>
              <td colSpan={2} style={td} />
            </tr>
          </tfoot>
        </table>
        </div>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.budget.some((b) => b.id === editing.id) ? "Edit line" : "Add line"}
          footer={
            <>
              {data.budget.some((b) => b.id === editing.id) && (
                <Button
                  color="tertiary-destructive"
                  onClick={() => {
                    const line = editing;
                    setEditing(null);
                    confirm(`Remove ${line.category}?`, () => {
                      void removeItem("budget", line.id);
                    });
                  }}
                >
                  Delete
                </Button>
              )}
              <Button color="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button color="primary" onClick={() => { void save(); }}>Save</Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="Category"
              value={editing.category}
              onChange={(v) => setEditing({ ...editing, category: v })}
            />
            <Input
              label="Vendor"
              value={editing.vendor}
              onChange={(v) => setEditing({ ...editing, vendor: v })}
            />
            <div className="field-row">
              <Input
                label="Estimated ($)"
                type="text"
                inputMode="numeric"
                value={String(editing.estimated)}
                onChange={(v) => setEditing({ ...editing, estimated: Number(v) || 0 })}
              />
              <Input
                label="Actual ($)"
                type="text"
                inputMode="numeric"
                value={String(editing.actual)}
                onChange={(v) => setEditing({ ...editing, actual: Number(v) || 0 })}
              />
            </div>
            <div className="field-row">
              <Input
                label="Paid ($)"
                type="text"
                inputMode="numeric"
                value={String(editing.paid)}
                onChange={(v) => setEditing({ ...editing, paid: Number(v) || 0 })}
              />
              <NativeSelect
                label="Status"
                value={editing.status}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as PaymentStatus })
                }
                options={STATUSES.map((s) => ({ label: s.label, value: s.value }))}
              />
            </div>
          </div>
        </Modal>
      )}

      {editTotal && (
        <Modal
          open
          onClose={() => setEditTotal(false)}
          title="Edit total budget"
          footer={
            <>
              <Button color="secondary" onClick={() => setEditTotal(false)}>Done</Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="Total budget ($)"
              type="text"
              inputMode="numeric"
              value={String(data.budgetTotal)}
              onChange={(v) => {
                void setTopLevel("budgetTotal", Number(v) || 0);
              }}
            />
          </div>
        </Modal>
      )}

      {confirmNode}
    </div>
  );
}
