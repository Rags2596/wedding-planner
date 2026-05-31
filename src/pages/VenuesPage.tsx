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
          <button className="btn btn-primary" onClick={() => setEditing(emptyVenue())}>
            {I.plus} Add venue
          </button>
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
                <button className="btn btn-sm" onClick={() => setEditing({ ...v })}>
                  {I.edit} Edit
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() =>
                    confirm(`Remove ${v.name}?`, () => {
                      void removeItem("venues", v.id);
                    })
                  }
                >
                  {I.trash}
                </button>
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
              <button className="btn" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  void save();
                }}
              >
                Save
              </button>
            </>
          }
        >
          <div className="field">
            <label className="label">Name</label>
            <input
              className="input"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">City</label>
              <input
                className="input"
                value={editing.city}
                onChange={(e) => setEditing({ ...editing, city: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Capacity</label>
              <input
                className="input"
                type="number"
                value={editing.capacity}
                onChange={(e) => setEditing({ ...editing, capacity: +e.target.value })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Price ($)</label>
              <input
                className="input"
                type="number"
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: +e.target.value })}
              />
            </div>
            <div className="field">
              <label className="label">Status</label>
              <select
                className="select"
                value={editing.status}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as VenueStatus })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label className="label">Pros</label>
            <textarea
              className="textarea"
              value={editing.pros}
              onChange={(e) => setEditing({ ...editing, pros: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="label">Cons</label>
            <textarea
              className="textarea"
              value={editing.cons}
              onChange={(e) => setEditing({ ...editing, cons: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Rating</label>
              <select
                className="select"
                value={editing.rating}
                onChange={(e) => setEditing({ ...editing, rating: +e.target.value })}
              >
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} star{n !== 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div
              className="field"
              style={{ display: "flex", alignItems: "flex-end", gap: 8, paddingBottom: 4 }}
            >
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={editing.visited}
                  onChange={(e) => setEditing({ ...editing, visited: e.target.checked })}
                />{" "}
                Visited
              </label>
            </div>
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
