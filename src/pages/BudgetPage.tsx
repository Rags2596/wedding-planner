import { useState, type CSSProperties } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { formatMoney } from "../utils/format";
import { uid } from "../utils/ids";
import type { BudgetLine, PaymentStatus } from "../data/types";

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
          <button className="btn btn-primary" onClick={() => setEditing(emptyLine())}>
            {I.plus} Add line
          </button>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 28 }}>
        <div className="card">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Total budget</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <div style={{ fontFamily: "var(--serif)", fontSize: 28, fontStyle: "italic" }}>
              {formatMoney(data.budgetTotal)}
            </div>
            <button className="btn btn-sm" onClick={() => setEditTotal(true)}>
              Edit
            </button>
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
              style={{ width: (totalPaid / data.budgetTotal) * 100 + "%" }}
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
      </div>

      <div className="card-flush">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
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
              <tr key={b.id} style={{ borderTop: "1px solid var(--line-soft)" }}>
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
                  <button className="btn btn-sm" onClick={() => setEditing({ ...b })}>
                    {I.edit}
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    style={{ marginLeft: 6 }}
                    onClick={() =>
                      confirm(`Remove ${b.category}?`, () => {
                        void removeItem("budget", b.id);
                      })
                    }
                  >
                    {I.trash}
                  </button>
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

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.budget.some((b) => b.id === editing.id) ? "Edit line" : "Add line"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Category</label>
            <input
              className="input"
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="label">Vendor</label>
            <input
              className="input"
              value={editing.vendor}
              onChange={(e) => setEditing({ ...editing, vendor: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Estimated ($)</label>
              <input
                className="input"
                type="number"
                value={editing.estimated}
                onChange={(e) => setEditing({ ...editing, estimated: +e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Actual ($)</label>
              <input
                className="input"
                type="number"
                value={editing.actual}
                onChange={(e) => setEditing({ ...editing, actual: +e.target.value })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Paid ($)</label>
              <input
                className="input"
                type="number"
                value={editing.paid}
                onChange={(e) => setEditing({ ...editing, paid: +e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Status</label>
              <select
                className="select"
                value={editing.status}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as PaymentStatus })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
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
              <button className="btn" onClick={() => setEditTotal(false)}>Done</button>
            </>
          }
        >
          <div className="field">
            <label className="label">Total budget ($)</label>
            <input
              className="input"
              type="number"
              value={data.budgetTotal}
              onChange={(e) => {
                void setTopLevel("budgetTotal", +e.target.value);
              }}
            />
          </div>
        </Modal>
      )}

      {confirmNode}
    </div>
  );
}
