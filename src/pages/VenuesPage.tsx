import { useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { formatMoney } from "../utils/format";
import { uid } from "../utils/ids";
import type { Venue, VenueStatus } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { NativeSelect } from "@/components/base/select/select-native";
import { Checkbox } from "@/components/base/checkbox/checkbox";

const STATUSES: VenueStatus[] = ["considering", "shortlisted", "visiting", "booked"];

function emptyVenue(): Venue {
  return {
    id: uid("v"),
    name: "",
    city: "",
    capacity: 100,
    price: 0,
    status: "considering",
    pros: "",
    cons: "",
    contact: "",
    site: "",
    visited: false,
    rating: 0,
    photos: [],
  };
}

export function VenuesPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const [editing, setEditing] = useState<Venue | null>(null);
  const [confirm, confirmNode] = useConfirm();

  const save = async () => {
    if (!editing) return;
    const exists = data.venues.some((v) => v.id === editing.id);
    if (exists) await updateItem("venues", editing.id, editing);
    else await addItem("venues", editing);
    setEditing(null);
  };

  return (
    <div>
      <PageHead
        eyebrow="Where we'll say yes"
        title="Venues"
        sub="Shortlist the places, keep notes on the visits, compare pricing side-by-side."
        actions={
          <Button size="sm" color="primary" iconLeading={I.plus} onClick={() => setEditing(emptyVenue())}>
            Add venue
          </Button>
        }
      />

      <div className="grid g-auto">
        {data.venues.map((v) => (
          <div key={v.id} className="card-flush">
            <div style={{ display: "flex", height: 160, gap: 2 }}>
              {v.photos.length === 0 ? (
                <div
                  style={{
                    flex: 1,
                    background: "var(--cream-2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--ink-muted)",
                    fontSize: 12,
                    fontStyle: "italic",
                  }}
                >
                  No photos yet
                </div>
              ) : (
                v.photos.map((p, i) => (
                  <div key={i} style={{ flex: 1, background: p, position: "relative" }}>
                    {i === 0 && (
                      <div
                        style={{
                          position: "absolute",
                          top: 10,
                          left: 10,
                          background: "rgba(255,255,255,0.85)",
                          padding: "3px 10px",
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 500,
                        }}
                      >
                        {v.photos.length} photos
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <div style={{ padding: 18 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 4,
                }}
              >
                <div>
                  <div
                    style={{ fontFamily: "var(--serif)", fontSize: 20, fontStyle: "italic" }}
                  >
                    {v.name}
                  </div>
                  <div style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                    {v.city} · {v.capacity} guests
                  </div>
                </div>
                <div style={{ color: "var(--butter-deep)", fontSize: 13 }}>
                  {"★".repeat(v.rating)}
                  <span style={{ color: "var(--line)" }}>{"★".repeat(5 - v.rating)}</span>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginTop: 10,
                  marginBottom: 12,
                }}
              >
                <StatusChip status={v.status} />
                {v.visited && <span className="chip chip-sage">Visited</span>}
                <span className="spacer" />
                <div style={{ fontFamily: "var(--serif)", fontSize: 18, fontStyle: "italic" }}>
                  {formatMoney(v.price)}
                </div>
              </div>
              {v.pros && (
                <div style={{ fontSize: 13, color: "var(--ink-soft)", marginBottom: 6 }}>
                  <strong style={{ color: "var(--ok)" }}>+</strong> {v.pros}
                </div>
              )}
              {v.cons && (
                <div style={{ fontSize: 13, color: "var(--ink-soft)" }}>
                  <strong style={{ color: "var(--err)" }}>−</strong> {v.cons}
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: "1px solid var(--line-soft)",
                }}
              >
                <Button size="sm" color="secondary" iconLeading={I.edit} onClick={() => setEditing({ ...v })}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  color="primary-destructive"
                  iconLeading={I.trash}
                  onClick={() =>
                    confirm(`Remove ${v.name}?`, () => {
                      void removeItem("venues", v.id);
                    })
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      {data.venues.length === 0 && (
        <div className="empty">
          <div className="big">No venues yet</div>
          <div>Start the shortlist — add your first one above.</div>
        </div>
      )}

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={data.venues.some((v) => v.id === editing.id) ? "Edit venue" : "Add venue"}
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
              label="Name"
              value={editing.name}
              onChange={(v) => setEditing({ ...editing, name: v })}
            />
            <div className="field-row">
              <Input
                label="City"
                value={editing.city}
                onChange={(v) => setEditing({ ...editing, city: v })}
              />
              <Input
                label="Capacity"
                type="text"
                inputMode="numeric"
                value={String(editing.capacity)}
                onChange={(v) => setEditing({ ...editing, capacity: Number(v) || 0 })}
              />
            </div>
            <div className="field-row">
              <Input
                label="Price ($)"
                type="text"
                inputMode="numeric"
                value={String(editing.price)}
                onChange={(v) => setEditing({ ...editing, price: Number(v) || 0 })}
              />
              <NativeSelect
                label="Status"
                value={editing.status}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as VenueStatus })
                }
                options={STATUSES.map((s) => ({
                  label: s[0].toUpperCase() + s.slice(1),
                  value: s,
                }))}
              />
            </div>
            <TextArea
              label="Pros"
              value={editing.pros}
              onChange={(v) => setEditing({ ...editing, pros: v })}
            />
            <TextArea
              label="Cons"
              value={editing.cons}
              onChange={(v) => setEditing({ ...editing, cons: v })}
            />
            <div className="field-row">
              <NativeSelect
                label="Rating"
                value={String(editing.rating)}
                onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) || 0 })}
                options={[0, 1, 2, 3, 4, 5].map((n) => ({
                  label: `${n} star${n !== 1 ? "s" : ""}`,
                  value: String(n),
                }))}
              />
              <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 4 }}>
                <Checkbox
                  label="Visited"
                  isSelected={editing.visited}
                  onChange={(v) => setEditing({ ...editing, visited: v })}
                />
              </div>
            </div>
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
