import { useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { uid } from "../utils/ids";
import type { PaymentStatus, Vendor } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { NativeSelect } from "@/components/base/select/select-native";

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
          <Button color="primary" iconLeading={I.plus} onClick={() => setEditing(emptyVendor())}>
            Add vendor
          </Button>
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
                    <div className="min-w-0" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {I.phone}{" "}
                      <a className="min-w-0 break-all" href={`tel:${v.phone.replace(/\s+/g, "")}`}>
                        {v.phone}
                      </a>
                    </div>
                  )}
                  {v.email && v.email !== "—" && (
                    <div className="min-w-0" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {I.mail}{" "}
                      <a className="min-w-0 break-all" href={`mailto:${v.email}`}>
                        {v.email}
                      </a>
                    </div>
                  )}
                  {v.instagram && (
                    <div className="min-w-0" style={{ color: "var(--rose)" }}>
                      <a
                        className="min-w-0 break-all"
                        style={{ color: "inherit" }}
                        href={`https://instagram.com/${v.instagram.replace(/^@/, "")}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {v.instagram}
                      </a>
                    </div>
                  )}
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
                  <Button size="sm" color="secondary" iconLeading={I.edit} onClick={() => setEditing({ ...v })}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    color="primary-destructive"
                    iconLeading={I.trash}
                    onClick={() =>
                      confirm(`Remove ${v.name}?`, () => {
                        void removeItem("vendors", v.id);
                      })
                    }
                  />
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
            <div className="field-row">
              <Input
                label="Business name"
                value={editing.name}
                onChange={(v) => setEditing({ ...editing, name: v })}
              />
              <Input
                label="Role / category"
                value={editing.role}
                onChange={(v) => setEditing({ ...editing, role: v })}
                placeholder="Photographer, DJ, Florist..."
              />
            </div>
            <Input
              label="Contact person"
              value={editing.contact}
              onChange={(v) => setEditing({ ...editing, contact: v })}
            />
            <div className="field-row">
              <Input
                label="Phone"
                value={editing.phone}
                onChange={(v) => setEditing({ ...editing, phone: v })}
              />
              <Input
                label="Email"
                value={editing.email}
                onChange={(v) => setEditing({ ...editing, email: v })}
              />
            </div>
            <div className="field-row">
              <Input
                label="Instagram"
                value={editing.instagram ?? ""}
                onChange={(v) => setEditing({ ...editing, instagram: v })}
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
            <TextArea
              label="Notes"
              value={editing.notes}
              onChange={(v) => setEditing({ ...editing, notes: v })}
            />
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
