import { useState, type ReactNode } from "react";
import { useWedding } from "../hooks/useWedding";
import type { OnboardingPayload, WeddingEvent } from "../data/types";
import { EVENT_PRESETS } from "../data/eventPresets";
import { uid } from "../utils/ids";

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
              <div className="field">
                <label className="label">Partner A</label>
                <input
                  className="input"
                  value={partnerA}
                  onChange={(e) => setPartnerA(e.target.value)}
                  autoFocus
                  placeholder="e.g. Priya"
                />
              </div>
              <div className="field">
                <label className="label">Partner B</label>
                <input
                  className="input"
                  value={partnerB}
                  onChange={(e) => setPartnerB(e.target.value)}
                  placeholder="e.g. James"
                />
              </div>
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
              <input
                className="input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                autoFocus
              />
            </div>
            <div className="field">
              <label className="label">Venue city (optional)</label>
              <input
                className="input"
                value={venueCity}
                onChange={(e) => setVenueCity(e.target.value)}
                placeholder="e.g. Goa, India"
              />
            </div>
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
                        <button
                          key={ev.id}
                          type="button"
                          className={"onboarding-pill" + (active ? " active" : "")}
                          onClick={() => togglePreset(ev)}
                          title={ev.hint}
                        >
                          {ev.label}
                        </button>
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
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    className="input"
                    style={{ flex: "1 1 180px", minWidth: 0 }}
                    placeholder="Event name (e.g. Tea ceremony)"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom();
                      }
                    }}
                  />
                  <input
                    className="input"
                    style={{ flex: "1 1 180px", minWidth: 0 }}
                    placeholder="Short hint (optional)"
                    value={customHint}
                    onChange={(e) => setCustomHint(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={addCustom}
                    disabled={!customLabel.trim()}
                  >
                    Add
                  </button>
                </div>
              </div>

              {selectedList.length > 0 && (
                <div>
                  <div
                    className="eyebrow"
                    style={{ marginBottom: 8, fontSize: 11, letterSpacing: "0.1em" }}
                  >
                    Selected ({selectedList.length}) — drag order sets sequence; rename or remove as needed
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {selectedList.map((ev, idx) => {
                      const isEditing = editingId === ev.id;
                      return (
                        <div
                          key={ev.id}
                          style={{
                            display: "flex",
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
                              <input
                                className="input"
                                style={{ flex: "1 1 140px", minWidth: 0 }}
                                value={editLabel}
                                onChange={(e) => setEditLabel(e.target.value)}
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitEdit();
                                  }
                                  if (e.key === "Escape") setEditingId(null);
                                }}
                              />
                              <input
                                className="input"
                                style={{ flex: "1 1 140px", minWidth: 0 }}
                                value={editHint}
                                placeholder="Hint (optional)"
                                onChange={(e) => setEditHint(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitEdit();
                                  }
                                  if (e.key === "Escape") setEditingId(null);
                                }}
                              />
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={commitEdit}
                                disabled={!editLabel.trim()}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 500, fontSize: 14 }}>{ev.label}</div>
                                {ev.hint && (
                                  <div style={{ color: "var(--ink-muted)", fontSize: 12 }}>
                                    {ev.hint}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => move(ev.id, -1)}
                                disabled={idx === 0}
                                title="Move up"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => move(ev.id, 1)}
                                disabled={idx === selectedList.length - 1}
                                title="Move down"
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => startEdit(ev)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                onClick={() => removeSelected(ev.id)}
                              >
                                Remove
                              </button>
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
            <div className="field">
              <label className="label">Total budget (AUD)</label>
              <input
                className="input"
                type="number"
                value={budget}
                min={0}
                step={1_000}
                onChange={(e) => setBudget(+e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              {[20_000, 40_000, 60_000, 100_000].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setBudget(n)}
                >
                  ${(n / 1_000).toFixed(0)}k
                </button>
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
              <button className="btn" onClick={back}>
                ← Back
              </button>
            )}
          </div>
          <div className="right">
            {step === 0 && (
              <button className="btn btn-primary" onClick={next}>
                Let&rsquo;s start →
              </button>
            )}
            {step > 0 && step < TOTAL_STEPS - 2 && (
              <button className="btn btn-primary" onClick={next} disabled={!canAdvance}>
                Next →
              </button>
            )}
            {step === TOTAL_STEPS - 2 && (
              <button
                className="btn btn-accent"
                onClick={next}
                disabled={!canAdvance || submitting}
              >
                Finish ♡
              </button>
            )}
            {step === TOTAL_STEPS - 1 && !submitting && !error && (
              <button
                className="btn btn-primary"
                onClick={() => {
                  /* provider will swap to app once onboarded; no-op if already swapped */
                }}
                disabled
              >
                Taking you in…
              </button>
            )}
            {step === TOTAL_STEPS - 1 && error && (
              <button
                className="btn btn-primary"
                onClick={() => {
                  setError(null);
                  setStep(TOTAL_STEPS - 2);
                }}
              >
                Try again
              </button>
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
