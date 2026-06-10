import { useMemo, useState } from "react";
import { useWedding } from "../hooks/useWedding";
import { useConfirm } from "../hooks/useConfirm";
import { I } from "../components/Icon";
import { Modal } from "../components/Modal";
import { PageHead } from "../components/PageHead";
import { uid } from "../utils/ids";
import { EVENT_PRESETS, type EventPreset } from "../data/eventPresets";
import type { Couple, Guest, WeddingEvent } from "../data/types";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

export function SettingsPage() {
  const { data, addItem, updateItem, removeItem, replaceCollection, setTopLevel } =
    useWedding();
  const [editing, setEditing] = useState<WeddingEvent | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [presetSelection, setPresetSelection] = useState<Set<string>>(new Set());
  const [confirm, confirmNode] = useConfirm();

  const events = useMemo(
    () => [...data.events].sort((a, b) => a.order - b.order),
    [data.events],
  );

  const existingIds = new Set(events.map((e) => e.id));

  const openNew = () => {
    setEditing({ id: uid("ev"), label: "", hint: "", order: events.length });
    setIsNew(true);
  };

  const openEdit = (ev: WeddingEvent) => {
    setEditing({ ...ev });
    setIsNew(false);
  };

  const saveEvent = async () => {
    if (!editing || !editing.label.trim()) return;
    const payload: WeddingEvent = {
      ...editing,
      label: editing.label.trim(),
      hint: editing.hint.trim(),
    };
    if (isNew) {
      await addItem("events", payload);
      await setTopLevel("couple", {
        ...data.couple,
        events: [...data.couple.events, payload.id],
      } as Couple);
    } else {
      await updateItem("events", payload.id, payload);
    }
    setEditing(null);
  };

  const deleteEvent = async (ev: WeddingEvent) => {
    // Remove the event record
    await removeItem("events", ev.id);

    // Remove its id from couple.events
    if (data.couple.events.includes(ev.id)) {
      await setTopLevel("couple", {
        ...data.couple,
        events: data.couple.events.filter((id) => id !== ev.id),
      } as Couple);
    }

    // Strip from any guest's events array
    for (const g of data.guests) {
      if (g.events.includes(ev.id)) {
        const nextEvents = g.events.filter((id) => id !== ev.id);
        await updateItem("guests", g.id, { events: nextEvents } as Partial<Guest>);
      }
    }
  };

  const move = async (ev: WeddingEvent, direction: -1 | 1) => {
    const idx = events.findIndex((e) => e.id === ev.id);
    const target = idx + direction;
    if (target < 0 || target >= events.length) return;
    const reordered = [...events];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    const next = reordered.map((e, i) => ({ ...e, order: i }));
    await replaceCollection("events", next);
  };

  const togglePreset = (id: string) => {
    setPresetSelection((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addSelectedPresets = async () => {
    const toAdd: EventPreset[] = [];
    for (const group of EVENT_PRESETS) {
      for (const preset of group.events) {
        if (presetSelection.has(preset.id) && !existingIds.has(preset.id)) {
          toAdd.push(preset);
        }
      }
    }
    for (let i = 0; i < toAdd.length; i++) {
      const preset = toAdd[i];
      const ev: WeddingEvent = {
        id: preset.id,
        label: preset.label,
        hint: preset.hint,
        order: events.length + i,
      };
      await addItem("events", ev);
    }
    const newIds = toAdd.map((p) => p.id).filter((id) => !data.couple.events.includes(id));
    if (newIds.length > 0) {
      await setTopLevel("couple", {
        ...data.couple,
        events: [...data.couple.events, ...newIds],
      } as Couple);
    }
    setPresetSelection(new Set());
    setPresetsOpen(false);
  };

  return (
    <div>
      <PageHead
        eyebrow="Your wedding, your way"
        title="Settings"
        sub="Manage the ceremonies and events that shape your planner — add your own or pick from the preset library."
        actions={
          <>
            <Button color="secondary" onClick={() => setPresetsOpen(true)}>
              From presets
            </Button>
            <Button color="primary" iconLeading={I.plus} onClick={openNew}>
              Add event
            </Button>
          </>
        }
      />

      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 14,
          }}
        >
          <div>
            <div className="card-title">Events & ceremonies</div>
            <div className="card-sub">
              Shown on the guest list, menu suggestions, playlist, inspiration, and gifts.
            </div>
          </div>
        </div>

        {events.length === 0 ? (
          <div
            style={{
              color: "var(--ink-muted)",
              fontSize: 13.5,
              fontStyle: "italic",
              padding: "18px 0",
            }}
          >
            No events yet — add one above to start tagging guests, menus and songs.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {events.map((ev, idx) => (
              <div
                key={ev.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  padding: "10px 4px",
                  borderTop: idx > 0 ? "1px solid var(--line-soft)" : "none",
                }}
              >
                <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                  <div style={{ fontWeight: 500 }}>{ev.label}</div>
                  {ev.hint && (
                    <div style={{ color: "var(--ink-muted)", fontSize: 12 }}>{ev.hint}</div>
                  )}
                </div>
                <Button
                  size="sm"
                  color="secondary"
                  onClick={() => void move(ev, -1)}
                  isDisabled={idx === 0}
                  aria-label="Move up"
                >
                  ↑
                </Button>
                <Button
                  size="sm"
                  color="secondary"
                  onClick={() => void move(ev, 1)}
                  isDisabled={idx === events.length - 1}
                  aria-label="Move down"
                >
                  ↓
                </Button>
                <Button
                  size="sm"
                  color="secondary"
                  iconLeading={I.edit}
                  aria-label="Edit"
                  onClick={() => openEdit(ev)}
                />
                <Button
                  size="sm"
                  color="primary-destructive"
                  iconLeading={I.trash}
                  aria-label="Remove"
                  onClick={() =>
                    confirm(
                      `Remove "${ev.label}"? It will also be removed from any guests tagged with it.`,
                      () => {
                        void deleteEvent(ev);
                      },
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title={isNew ? "Add event" : "Edit event"}
          footer={
            <>
              <Button color="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                color="primary"
                onClick={() => { void saveEvent(); }}
                isDisabled={!editing.label.trim()}
              >
                Save
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3.5">
            <Input
              label="Event name"
              value={editing.label}
              onChange={(v) => setEditing({ ...editing, label: v })}
              autoFocus
              placeholder="e.g. Tea ceremony, Sangeet"
            />
            <Input
              label="Short hint (optional)"
              value={editing.hint}
              onChange={(v) => setEditing({ ...editing, hint: v })}
              placeholder="e.g. Chinese family blessing"
            />
          </div>
        </Modal>
      )}

      {presetsOpen && (
        <Modal
          open
          onClose={() => {
            setPresetsOpen(false);
            setPresetSelection(new Set());
          }}
          maxWidth={680}
          title="Add from presets"
          footer={
            <>
              <Button
                color="secondary"
                onClick={() => {
                  setPresetsOpen(false);
                  setPresetSelection(new Set());
                }}
              >
                Cancel
              </Button>
              <Button
                color="primary"
                onClick={() => { void addSelectedPresets(); }}
                isDisabled={presetSelection.size === 0}
              >
                Add {presetSelection.size || ""} event{presetSelection.size === 1 ? "" : "s"}
              </Button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {EVENT_PRESETS.map((group) => (
              <div key={group.region}>
                <div
                  className="eyebrow"
                  style={{ marginBottom: 8, fontSize: 11, letterSpacing: "0.1em" }}
                >
                  {group.region}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {group.events.map((ev) => {
                    const already = existingIds.has(ev.id);
                    const active = presetSelection.has(ev.id);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        className={
                          "onboarding-pill" + (active ? " active" : "") + (already ? " done" : "")
                        }
                        onClick={() => !already && togglePreset(ev.id)}
                        title={already ? "Already added" : ev.hint}
                        disabled={already}
                        style={already ? { opacity: 0.5, cursor: "default" } : undefined}
                      >
                        {ev.label}
                        {already ? " ✓" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {confirmNode}
    </div>
  );
}
