import { useState, type CSSProperties, type MouseEvent } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { StatusChip } from "../components/StatusChip";
import { StatMini2 } from "../components/StatCards";
import { uid } from "../utils/ids";
import type { Guest, Meal, RsvpStatus, Side } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { NativeSelect } from "@/components/base/select/select-native";
import { Checkbox } from "@/components/base/checkbox/checkbox";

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
          <Button color="primary" iconLeading={I.plus} onClick={() => setEditing(emptyGuest())}>
            Add guest
          </Button>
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
          <Input
            className="max-w-[260px]"
            placeholder="Search by name..."
            value={filter.q}
            onChange={(v) => setFilter({ ...filter, q: v })}
          />
          <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>SIDE:</span>
          {(["all", "Bride", "Groom"] as const).map((o) => (
            <Button
              key={o}
              size="sm"
              color={filter.side === o ? "primary" : "secondary"}
              onClick={() => setFilter({ ...filter, side: o })}
            >
              {o}
            </Button>
          ))}
          <span style={{ fontSize: 12, color: "var(--ink-muted)", marginLeft: 10 }}>RSVP:</span>
          {(["all", "yes", "maybe", "pending", "no"] as const).map((o) => (
            <Button
              key={o}
              size="sm"
              color={filter.rsvp === o ? "primary" : "secondary"}
              onClick={() => setFilter({ ...filter, rsvp: o })}
            >
              {o}
            </Button>
          ))}
          {events.length > 0 && (
            <>
              <span style={{ fontSize: 12, color: "var(--ink-muted)", marginLeft: 10 }}>EVENT:</span>
              <Button
                size="sm"
                color={filter.event === "all" ? "primary" : "secondary"}
                onClick={() => setFilter({ ...filter, event: "all" })}
              >
                all
              </Button>
              {events.map((ev) => (
                <Button
                  key={ev.id}
                  size="sm"
                  color={filter.event === ev.id ? "primary" : "secondary"}
                  onClick={() => setFilter({ ...filter, event: ev.id })}
                >
                  {ev.label}
                </Button>
              ))}
            </>
          )}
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
                  <Button
                    size="sm"
                    color="tertiary-destructive"
                    iconLeading={I.trash}
                    onClick={(e: MouseEvent) => {
                      e.stopPropagation();
                      confirm(`Remove ${g.name}?`, () => {
                        void removeItem("guests", g.id);
                      });
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          maxWidth={620}
          title={data.guests.some((g) => g.id === editing.id) ? "Edit guest" : "Add guest"}
          footer={
            <>
              {data.guests.some((g) => g.id === editing.id) && (
                <Button
                  color="tertiary-destructive"
                  onClick={() => {
                    const g = editing;
                    setEditing(null);
                    confirm(`Remove ${g.name}?`, () => {
                      void removeItem("guests", g.id);
                    });
                  }}
                >
                  Delete
                </Button>
              )}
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
                label="Name"
                value={editing.name}
                onChange={(v) => setEditing({ ...editing, name: v })}
                autoFocus
              />
              <Input
                label="Relation"
                value={editing.relation}
                onChange={(v) => setEditing({ ...editing, relation: v })}
              />
            </div>
            <div className="field-row">
              <NativeSelect
                label="Side"
                value={editing.side}
                onChange={(e) => setEditing({ ...editing, side: e.target.value as Side })}
                options={(["Bride", "Groom", "Both"] as const).map((o) => ({
                  label: o,
                  value: o,
                }))}
              />
              <NativeSelect
                label="RSVP"
                value={editing.rsvp}
                onChange={(e) => setEditing({ ...editing, rsvp: e.target.value as RsvpStatus })}
                options={[
                  { label: "Pending", value: "pending" },
                  { label: "Yes", value: "yes" },
                  { label: "Maybe", value: "maybe" },
                  { label: "No", value: "no" },
                ]}
              />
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
                      <Button
                        key={ev.id}
                        size="sm"
                        color={active ? "primary" : "secondary"}
                        onClick={() =>
                          setEditing({
                            ...editing,
                            events: active
                              ? editing.events.filter((x) => x !== ev.id)
                              : [...editing.events, ev.id],
                          })
                        }
                      >
                        {ev.label}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="field-row">
              <NativeSelect
                label="Meal"
                value={editing.meal}
                onChange={(e) => setEditing({ ...editing, meal: e.target.value as Meal })}
                options={[
                  { label: "Vegetarian", value: "veg" },
                  { label: "Non-veg", value: "non-veg" },
                  { label: "—", value: "—" },
                ]}
              />
              <Input
                label="Dietary notes"
                value={editing.dietary}
                onChange={(v) => setEditing({ ...editing, dietary: v })}
                placeholder="Allergies, Jain, vegan..."
              />
            </div>
            <div className="field-row">
              <Input
                label="Phone"
                value={editing.phone}
                onChange={(v) => setEditing({ ...editing, phone: v })}
              />
              <Input
                label="Address / City"
                value={editing.address}
                onChange={(v) => setEditing({ ...editing, address: v })}
              />
            </div>
            <Checkbox
              label="Bringing a plus-one"
              isSelected={editing.plusOne}
              onChange={(v) => setEditing({ ...editing, plusOne: v })}
            />
          </div>
        </Modal>
      )}
      {confirmNode}
    </div>
  );
}
