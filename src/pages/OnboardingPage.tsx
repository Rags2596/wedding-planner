import { useState, type ReactNode } from "react";
import { CalendarDate, type DateValue } from "@internationalized/date";
import { useWedding } from "../hooks/useWedding";
import type { OnboardingPayload, WeddingEvent } from "../data/types";
import { EVENT_PRESETS } from "../data/eventPresets";
import { uid } from "../utils/ids";
import { DatePicker } from "@/components/application/date-picker/date-picker";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

/** "YYYY-MM-DD" → DateValue (null if empty/invalid). */
function parseISO(value: string): DateValue | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  return new CalendarDate(Number(m[1]), Number(m[2]), Number(m[3]));
}

const TOTAL_STEPS = 6;

interface DraftEvent {
  id: string;
  label: string;
  hint: string;
  custom: boolean;
}

export function OnboardingPage() {
  const { onboard } = useWedding();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [partnerA, setPartnerA] = useState("");
  const [partnerB, setPartnerB] = useState("");
  const [date, setDate] = useState("");
  const [venueCity, setVenueCity] = useState("");
  const [selectedList, setSelectedList] = useState<DraftEvent[]>([]);
  const [customLabel, setCustomLabel] = useState("");
  const [customHint, setCustomHint] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editHint, setEditHint] = useState("");
  const [budget, setBudget] = useState<number>(40_000);

  const selectedIds = new Set(selectedList.map((e) => e.id));

  const togglePreset = (preset: { id: string; label: string; hint: string }) => {
    setSelectedList((prev) =>
      prev.some((e) => e.id === preset.id)
        ? prev.filter((e) => e.id !== preset.id)
        : [...prev, { ...preset, custom: false }],
    );
  };

  const addCustom = () => {
    const label = customLabel.trim();
    if (!label) return;
    const id = uid("ev");
    setSelectedList((prev) => [
      ...prev,
      { id, label, hint: customHint.trim(), custom: true },
    ]);
    setCustomLabel("");
    setCustomHint("");
  };

  const removeSelected = (id: string) => {
    setSelectedList((prev) => prev.filter((e) => e.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const move = (id: string, direction: -1 | 1) => {
    setSelectedList((prev) => {
      const idx = prev.findIndex((e) => e.id === id);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const startEdit = (ev: DraftEvent) => {
    setEditingId(ev.id);
    setEditLabel(ev.label);
    setEditHint(ev.hint);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const label = editLabel.trim();
    if (!label) return;
    setSelectedList((prev) =>
      prev.map((e) =>
        e.id === editingId ? { ...e, label, hint: editHint.trim() } : e,
      ),
    );
    setEditingId(null);
  };

  const canAdvance = (() => {
    switch (step) {
      case 0:
        return true;
      case 1:
        return partnerA.trim() !== "" && partnerB.trim() !== "";
      case 2:
        return date !== "";
      case 3:
        return selectedList.length > 0;
      case 4:
        return budget > 0;
      default:
        return true;
    }
  })();

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    const eventDefs: WeddingEvent[] = selectedList.map((e, idx) => ({
      id: e.id,
      label: e.label,
      hint: e.hint,
      order: idx,
    }));
    const payload: OnboardingPayload = {
      partnerA: partnerA.trim(),
      partnerB: partnerB.trim(),
      date,
      venueCity: venueCity.trim(),
      events: eventDefs.map((e) => e.id),
      eventDefs,
      budgetTotal: budget,
    };
    try {
      await onboard(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSubmitting(false);
    }
  };

  const next = () => {
    if (step === TOTAL_STEPS - 2) {
      void submit();
      setStep(TOTAL_STEPS - 1);
      return;
    }
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  return (
    <div className="onboarding">
      <div className="onboarding-card">
        <div className="onboarding-steps">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <div
              key={i}
              className={
                "onboarding-dot" + (i < step ? " done" : i === step ? " current" : "")
              }
            />
          ))}
        </div>

        {step === 0 && (
          <Step
            eyebrow="Hello, you two"
            title="Let's plan your day"
            sub="A few quick questions to set things up — names, date, ceremonies, budget. Nothing is fixed, you can change it later."
          >
            <div className="onboarding-big">♡</div>
          </Step>
        )}

        {step === 1 && (
          <Step
            eyebrow="Step 1 of 5"
            title="First, who's getting married?"
            sub="The names that go on the invitation."
          >
            <div className="field-row">
              <Input
                label="Partner A"
                value={partnerA}
                onChange={(v) => setPartnerA(v)}
                autoFocus
                placeholder="First name"
              />
              <Input
                label="Partner B"
                value={partnerB}
                onChange={(v) => setPartnerB(v)}
                placeholder="First name"
              />
            </div>
          </Step>
        )}

        {step === 2 && (
          <Step
            eyebrow="Step 2 of 5"
            title="When and where?"
            sub="Rough date is fine — we'll use it to work out what to plan and by when."
          >
            <div className="field">
              <label className="label">Wedding date</label>
              <DatePicker
                value={parseISO(date)}
                onChange={(v) => setDate(v ? v.toString() : "")}
              />
            </div>
            <Input
              label="Venue city (optional)"
              value={venueCity}
              onChange={(v) => setVenueCity(v)}
              placeholder="e.g. Goa, India"
            />
          </Step>
        )}

        {step === 3 && (
          <Step
            eyebrow="Step 3 of 5"
            title="Which ceremonies?"
            sub="Pick everything that's part of your celebration — across any traditions. Add custom events for anything we've missed."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {EVENT_PRESETS.map((group) => (
                <div key={group.region}>
                  <div
                    className="eyebrow"
                    style={{ marginBottom: 8, fontSize: 11, letterSpacing: "0.1em" }}
                  >
                    {group.region}
                  </div>
                  <div className="onboarding-pills">
                    {group.events.map((ev) => {
                      const active = selectedIds.has(ev.id);
                      return (
                        <Button
                          key={ev.id}
                          size="sm"
                          color={active ? "primary" : "secondary"}
                          onClick={() => togglePreset(ev)}
                          title={ev.hint}
                        >
                          {ev.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div>
                <div
                  className="eyebrow"
                  style={{ marginBottom: 8, fontSize: 11, letterSpacing: "0.1em" }}
                >
                  Add your own
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
                  <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                    <Input
                      placeholder="Event name (e.g. Tea ceremony)"
                      value={customLabel}
                      onChange={(v) => setCustomLabel(v)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustom();
                        }
                      }}
                    />
                  </div>
                  <div style={{ flex: "1 1 180px", minWidth: 0 }}>
                    <Input
                      placeholder="Short hint (optional)"
                      value={customHint}
                      onChange={(v) => setCustomHint(v)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustom();
                        }
                      }}
                    />
                  </div>
                  <Button
                    color="primary"
                    onClick={addCustom}
                    isDisabled={!customLabel.trim()}
                  >
                    Add
                  </Button>
                </div>
              </div>

              {selectedList.length > 0 && (
                <div>
                  <div
                    className="eyebrow"
                    style={{ marginBottom: 8, fontSize: 11, letterSpacing: "0.1em" }}
                  >
                    Selected ({selectedList.length}) — use the arrows to set the running order; rename or remove as needed
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {selectedList.map((ev, idx) => {
                      const isEditing = editingId === ev.id;
                      return (
                        <div
                          key={ev.id}
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 8,
                            padding: "8px 10px",
                            background: "var(--cream-2)",
                            border: "1px solid var(--line-soft)",
                            borderRadius: 8,
                          }}
                        >
                          {isEditing ? (
                            <>
                              <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                                <Input
                                  value={editLabel}
                                  onChange={(v) => setEditLabel(v)}
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      commitEdit();
                                    }
                                    if (e.key === "Escape") setEditingId(null);
                                  }}
                                />
                              </div>
                              <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                                <Input
                                  value={editHint}
                                  placeholder="Hint (optional)"
                                  onChange={(v) => setEditHint(v)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      commitEdit();
                                    }
                                    if (e.key === "Escape") setEditingId(null);
                                  }}
                                />
                              </div>
                              <Button
                                size="sm"
                                color="primary"
                                onClick={commitEdit}
                                isDisabled={!editLabel.trim()}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                color="secondary"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <>
                              <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                                <div style={{ fontWeight: 500, fontSize: 14 }}>{ev.label}</div>
                                {ev.hint && (
                                  <div style={{ color: "var(--ink-muted)", fontSize: 12 }}>
                                    {ev.hint}
                                  </div>
                                )}
                              </div>
                              <Button
                                size="sm"
                                color="secondary"
                                onClick={() => move(ev.id, -1)}
                                isDisabled={idx === 0}
                                title="Move up"
                              >
                                ↑
                              </Button>
                              <Button
                                size="sm"
                                color="secondary"
                                onClick={() => move(ev.id, 1)}
                                isDisabled={idx === selectedList.length - 1}
                                title="Move down"
                              >
                                ↓
                              </Button>
                              <Button
                                size="sm"
                                color="secondary"
                                onClick={() => startEdit(ev)}
                              >
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                color="primary-destructive"
                                onClick={() => removeSelected(ev.id)}
                              >
                                Remove
                              </Button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div style={{ color: "var(--ink-muted)", fontSize: 12.5, marginTop: 14 }}>
              {selectedList.length === 0
                ? "Pick at least one."
                : `${selectedList.length} selected · you can add more later.`}
            </div>
          </Step>
        )}

        {step === 4 && (
          <Step
            eyebrow="Step 4 of 5"
            title="What's the ceiling?"
            sub="Total budget across everything — venue, vendors, outfits, the lot. Just a starting number."
          >
            <Input
              label="Total budget (AUD)"
              type="text"
              inputMode="numeric"
              value={String(budget)}
              onChange={(v) => setBudget(Number(v) || 0)}
              autoFocus
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              {[20_000, 40_000, 60_000, 100_000].map((n) => (
                <Button
                  key={n}
                  size="sm"
                  color="secondary"
                  onClick={() => setBudget(n)}
                >
                  ${(n / 1_000).toFixed(0)}k
                </Button>
              ))}
            </div>
          </Step>
        )}

        {step === 5 && (
          <Step
            eyebrow="All set"
            title={submitting ? "Setting up your planner…" : "Beautiful."}
            sub={
              submitting
                ? "Saving your details — just a second."
                : error ??
                  "We've set you up with a default palette to start with. Add your to-dos, vendors, and guests whenever you're ready."
            }
          >
            <div className="onboarding-big">✦</div>
            {error && (
              <div style={{ color: "var(--err)", fontSize: 13, textAlign: "center" }}>
                Couldn&rsquo;t save: {error}
              </div>
            )}
          </Step>
        )}

        <div className="onboarding-actions">
          <div>
            {step > 0 && step < TOTAL_STEPS - 1 && (
              <Button color="secondary" onClick={back}>
                ← Back
              </Button>
            )}
          </div>
          <div className="right">
            {step === 0 && (
              <Button color="primary" onClick={next}>
                Let&rsquo;s start →
              </Button>
            )}
            {step > 0 && step < TOTAL_STEPS - 2 && (
              <Button color="primary" onClick={next} isDisabled={!canAdvance}>
                Next →
              </Button>
            )}
            {step === TOTAL_STEPS - 2 && (
              <Button
                color="primary"
                onClick={next}
                isDisabled={!canAdvance || submitting}
              >
                Finish ♡
              </Button>
            )}
            {step === TOTAL_STEPS - 1 && !submitting && !error && (
              <Button
                color="primary"
                onClick={() => {
                  /* provider will swap to app once onboarded; no-op if already swapped */
                }}
                isDisabled
              >
                Taking you in…
              </Button>
            )}
            {step === TOTAL_STEPS - 1 && error && (
              <Button
                color="primary"
                onClick={() => {
                  setError(null);
                  setStep(TOTAL_STEPS - 2);
                }}
              >
                Try again
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Step({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <div className="onboarding-eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      {sub && <div className="onboarding-sub">{sub}</div>}
      {children}
    </div>
  );
}
