import { useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { uid } from "../utils/ids";
import type { PaymentStatus, Vendor } from "../data/types";

const STATUSES: { value: PaymentStatus; label: string }[] = [
  { value: "inquiry", label: "Inquiry sent" },
  { value: "negotiating", label: "Negotiating" },
  { value: "booked", label: "Booked" },
  { value: "deposit-paid", label: "Deposit paid" },
  { value: "paid", label: "Paid in full" },
  { value: "delivered", label: "Delivered" },
];

function emptyVendor(): Vendor {
  return {
    id: uid("vd"),
    name: "",
    role: "",
    contact: "",
    phone: "",
    email: "",
    status: "inquiry",
    notes: "",
    instagram: "",
  };
}

export function VendorsPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [confirm, confirmNode] = useConfirm();

  const save = async () => {
    if (!editing) return;
    const exists = data.vendors.some((v) => v.id === editing.id);
    if (exists) await updateItem("vendors", editing.id, editing);
    else await addItem("vendors", editing);
    setEditing(null);
  };

  const grouped = data.vendors.reduce<Record<string, Vendor[]>>((acc, v) => {
    (acc[v.role] ??= []).push(v);
    return acc;
  }, {});

  return (
    <div>
      <PageHead
        eyebrow="Our people"
        title="Vendors"
        sub="Contacts, statuses, and the tiny notes that'll matter on the day."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing(emptyVendor())}>
            {I.plus} Add vendor
          </button>
        }
      />

      {Object.entries(grouped).map(([role, list]) => (
        <div key={role} style={{ marginBottom: 32 }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>{role}</div>
          <div className="grid g-auto">
            {list.map((v) => (
              <div key={v.id} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 10,
                  }}
                >
                  <div>
                    <div style={{ fontFamily: "var(--serif)", fontSize: 19, fontStyle: "italic" }}>
                      {v.name}
                    </div>
                    {v.contact && v.contact !== "—" && (
                      <div style={{ color: "var(--ink-muted)", fontSize: 13 }}>{v.contact}</div>
                    )}
                  </div>
                  <StatusChip status={v.status} />
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    fontSize: 13,
                    color: "var(--ink-soft)",
                  }}
                >
                  {v.phone && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {I.phone} <span>{v.phone}</span>
                    </div>
                  )}
                  {v.email && v.email !== "—" && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {I.mail} <span>{v.email}</span>
                    </div>
                  )}
                  {v.instagram && <div style={{ color: "var(--rose)" }}>{v.instagram}</div>}
                </div>
                {v.notes && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: "10px 12px",
                      background: "var(--cream-2)",
                      borderRadius: 10,
                      fontSize: 12.5,
                      color: "var(--ink-soft)",
                      fontStyle: "italic",
                    }}
                  >
                    {v.notes}
                  </div>
                )}
                <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
                  <button className="btn btn-sm" onClick={() => setEditing({ ...v })}>
                    {I.edit} Edit
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() =>
                      confirm(`Remove ${v.name}?`, () => {
                        void removeItem("vendors", v.id);
                      })
                    }
                  >
                    {I.trash}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.vendors.some((v) => v.id === editing.id) ? "Edit vendor" : "Add vendor"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field-row">
            <div className="field">
              <label className="label">Business name</label>
              <input
                className="input"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Role / category</label>
              <input
                className="input"
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                placeholder="Photographer, DJ, Florist..."
              />
            </div>
          </div>
          <div className="field">
            <label className="label">Contact person</label>
            <input
              className="input"
              value={editing.contact}
              onChange={(e) => setEditing({ ...editing, contact: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Phone</label>
              <input
                className="input"
                value={editing.phone}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Email</label>
              <input
                className="input"
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Instagram</label>
              <input
                className="input"
                value={editing.instagram ?? ""}
                onChange={(e) => setEditing({ ...editing, instagram: e.target.value })}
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
          <div className="field">
            <label className="label">Notes</label>
            <textarea
              className="textarea"
              value={editing.notes}
              onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
            />
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
