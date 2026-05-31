import { useState, type CSSProperties } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { StatMini2 } from "../components/StatCards";
import { uid } from "../utils/ids";
import type { Guest, Meal, RsvpStatus, Side } from "../data/types";

const th: CSSProperties = { textAlign: "left", padding: "11px 14px", fontWeight: 500 };
const td: CSSProperties = { padding: "11px 14px", fontSize: 13.5, verticalAlign: "top" };

interface Filter {
  side: "all" | Side;
  rsvp: "all" | RsvpStatus;
  event: "all" | string;
  q: string;
}

function emptyGuest(): Guest {
  return {
    id: uid("g"),
    name: "",
    side: "Bride",
    relation: "",
    rsvp: "pending",
    events: [],
    plusOne: false,
    meal: "veg",
    dietary: "",
    phone: "",
    address: "",
    table: null,
  };
}

export function GuestsPage() {
  const { data, addItem, updateItem, removeItem } = useWedding();
  const events = data.events;
  const labelFor = (id: string) => events.find((e) => e.id === id)?.label ?? id;
  const [editing, setEditing] = useState<Guest | null>(null);
  const [filter, setFilter] = useState<Filter>({
    side: "all",
    rsvp: "all",
    event: "all",
    q: "",
  });
  const [confirm, confirmNode] = useConfirm();

  const save = async () => {
    if (!editing) return;
    const exists = data.guests.some((g) => g.id === editing.id);
    if (exists) await updateItem("guests", editing.id, editing);
    else await addItem("guests", editing);
    setEditing(null);
  };

  const filtered = data.guests.filter((g) => {
    if (filter.side !== "all" && g.side !== filter.side) return false;
    if (filter.rsvp !== "all" && g.rsvp !== filter.rsvp) return false;
    if (filter.event !== "all" && !g.events.includes(filter.event)) return false;
    if (filter.q && !g.name.toLowerCase().includes(filter.q.toLowerCase())) return false;
    return true;
  });

  const totals = {
    all: data.guests.length,
    yes: data.guests.filter((g) => g.rsvp === "yes").length,
    plusOnes: data.guests.filter((g) => g.rsvp === "yes" && g.plusOne).length,
    pending: data.guests.filter((g) => g.rsvp === "pending").length,
    no: data.guests.filter((g) => g.rsvp === "no").length,
    veg: data.guests.filter((g) => g.rsvp === "yes" && g.meal === "veg").length,
    nonveg: data.guests.filter((g) => g.rsvp === "yes" && g.meal === "non-veg").length,
  };

  return (
    <div>
      <PageHead
        eyebrow="Our people"
        title="Guest list"
        sub="Everyone we want there. Dietary needs, which ceremonies they'll attend, plus-ones — all in one place."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing(emptyGuest())}>
            {I.plus} Add guest
          </button>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 20 }}>
        <StatMini2
          eyebrow="Invited"
          val={totals.all}
          sub={`${totals.plusOnes} with plus-one`}
        />
        <StatMini2
          eyebrow="Attending"
          val={totals.yes + totals.plusOnes}
          sub={`${totals.yes} guests + ${totals.plusOnes} plus-ones`}
        />
        <StatMini2 eyebrow="Pending" val={totals.pending} sub={`${totals.no} declined`} />
        <StatMini2
          eyebrow="Meals"
          val={`${totals.veg}V / ${totals.nonveg}NV`}
          sub="of attending guests"
        />
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row-wrap">
          <input
            className="input"
            style={{ maxWidth: 260 }}
            placeholder="Search by name..."
            value={filter.q}
            onChange={(e) => setFilter({ ...filter, q: e.target.value })}
          />
          <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>SIDE:</span>
          {(["all", "Bride", "Groom"] as const).map((o) => (
            <button
              key={o}
              className={"btn btn-sm" + (filter.side === o ? " btn-primary" : "")}
              onClick={() => setFilter({ ...filter, side: o })}
            >
              {o}
            </button>
          ))}
          <span style={{ fontSize: 12, color: "var(--ink-muted)", marginLeft: 10 }}>RSVP:</span>
          {(["all", "yes", "maybe", "pending", "no"] as const).map((o) => (
            <button
              key={o}
              className={"btn btn-sm" + (filter.rsvp === o ? " btn-primary" : "")}
              onClick={() => setFilter({ ...filter, rsvp: o })}
            >
              {o}
            </button>
          ))}
          {events.length > 0 && (
            <>
              <span style={{ fontSize: 12, color: "var(--ink-muted)", marginLeft: 10 }}>EVENT:</span>
              <button
                className={"btn btn-sm" + (filter.event === "all" ? " btn-primary" : "")}
                onClick={() => setFilter({ ...filter, event: "all" })}
              >
                all
              </button>
              {events.map((ev) => (
                <button
                  key={ev.id}
                  className={"btn btn-sm" + (filter.event === ev.id ? " btn-primary" : "")}
                  onClick={() => setFilter({ ...filter, event: ev.id })}
                >
                  {ev.label}
                </button>
              ))}
            </>
          )}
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
              <th style={th}>Guest</th>
              <th style={th}>Side</th>
              <th style={th}>Events</th>
              <th style={th}>RSVP</th>
              <th style={th}>Meal</th>
              <th style={th}>Dietary</th>
              <th style={th}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((g) => (
              <tr
                key={g.id}
                style={{ borderTop: "1px solid var(--line-soft)", cursor: "pointer" }}
                onClick={() => setEditing({ ...g })}
              >
                <td style={td}>
                  <div style={{ fontWeight: 500 }}>
                    {g.name}
                    {g.plusOne && (
                      <span className="chip chip-blush" style={{ marginLeft: 6, fontSize: 10 }}>
                        +1
                      </span>
                    )}
                  </div>
                  <div style={{ color: "var(--ink-muted)", fontSize: 12 }}>
                    {g.relation} · {g.address}
                  </div>
                </td>
                <td style={td}>
                  <span className={"chip " + (g.side === "Bride" ? "chip-blush" : "chip-sky")}>
                    {g.side}
                  </span>
                </td>
                <td style={td}>
                  <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                    {g.events.map((e) => (
                      <span key={e} className="chip" style={{ fontSize: 10 }}>
                        {labelFor(e)}
                      </span>
                    ))}
                  </div>
                </td>
                <td style={td}>
                  <StatusChip status={g.rsvp} />
                </td>
                <td style={td}>
                  {g.meal === "veg"
                    ? "🥬 Veg"
                    : g.meal === "non-veg"
                      ? "🍗 Non-veg"
                      : "—"}
                </td>
                <td style={{ ...td, color: "var(--ink-muted)", fontSize: 12.5 }}>
                  {g.dietary || "—"}
                </td>
                <td style={{ ...td, textAlign: "right" }}>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      confirm(`Remove ${g.name}?`, () => {
                        void removeItem("guests", g.id);
                      });
                    }}
                  >
                    {I.trash}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          maxWidth={620}
          title={data.guests.some((g) => g.id === editing.id) ? "Edit guest" : "Add guest"}
          footer={
            <>
              <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { void save(); }}>Save</button>
            </>
          }
        >
          <div className="field-row">
            <div className="field">
              <label className="label">Name</label>
              <input
                className="input"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                autoFocus
              />
            </div>
            <div className="field">
              <label className="label">Relation</label>
              <input
                className="input"
                value={editing.relation}
                onChange={(e) => setEditing({ ...editing, relation: e.target.value })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Side</label>
              <select
                className="select"
                value={editing.side}
                onChange={(e) => setEditing({ ...editing, side: e.target.value as Side })}
              >
                <option>Bride</option>
                <option>Groom</option>
                <option>Both</option>
              </select>
            </div>
            <div className="field">
              <label className="label">RSVP</label>
              <select
                className="select"
                value={editing.rsvp}
                onChange={(e) =>
                  setEditing({ ...editing, rsvp: e.target.value as RsvpStatus })
                }
              >
                <option value="pending">Pending</option>
                <option value="yes">Yes</option>
                <option value="maybe">Maybe</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label className="label">Events attending</label>
            {events.length === 0 ? (
              <div style={{ color: "var(--ink-muted)", fontSize: 12.5, fontStyle: "italic" }}>
                Add events in Settings to tag guests.
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {events.map((ev) => {
                  const active = editing.events.includes(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className={"btn btn-sm" + (active ? " btn-accent" : "")}
                      onClick={() =>
                        setEditing({
                          ...editing,
                          events: active
                            ? editing.events.filter((x) => x !== ev.id)
                            : [...editing.events, ev.id],
                        })
                      }
                      title={ev.hint || undefined}
                    >
                      {ev.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="field-row">
            <div className="field">
              <label className="label">Meal</label>
              <select
                className="select"
                value={editing.meal}
                onChange={(e) => setEditing({ ...editing, meal: e.target.value as Meal })}
              >
                <option value="veg">Vegetarian</option>
                <option value="non-veg">Non-veg</option>
                <option value="—">—</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Dietary notes</label>
              <input
                className="input"
                value={editing.dietary}
                onChange={(e) => setEditing({ ...editing, dietary: e.target.value })}
                placeholder="Allergies, Jain, vegan..."
              />
            </div>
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
              <label className="label">Address / City</label>
              <input
                className="input"
                value={editing.address}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })}
              />
            </div>
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
            <input
              type="checkbox"
              checked={editing.plusOne}
              onChange={(e) => setEditing({ ...editing, plusOne: e.target.checked })}
            />{" "}
            Bringing a plus-one
          </label>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
