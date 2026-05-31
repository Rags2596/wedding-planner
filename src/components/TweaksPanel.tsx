import { useState, type ReactNode } from "react";
import { I } from "./Icon";
import { useTweaks, type Tweaks } from "../hooks/useTweaks";
import { useWedding } from "../hooks/useWedding";

function TweakSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <div className="twk-sect">{label}</div>
      {children}
    </>
  );
}

interface Option<V extends string> {
  value: V;
  label: string;
}

function TweakRadio<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: Option<V>[];
  onChange: (v: V) => void;
}) {
  const idx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const n = options.length;
  return (
    <div className="twk-row">
      <div className="twk-lbl">
        <span>{label}</span>
      </div>
      <div className="twk-seg" role="radiogroup">
        <div
          className="twk-seg-thumb"
          style={{
            left: `calc(2px + ${idx} * (100% - 4px) / ${n})`,
            width: `calc((100% - 4px) / ${n})`,
          }}
        />
        {options.map((o) => (
          <button key={o.value} type="button" onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function TweakSelect<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: Option<V>[];
  onChange: (v: V) => void;
}) {
  return (
    <div className="twk-row">
      <div className="twk-lbl">
        <span>{label}</span>
      </div>
      <select
        className="twk-field"
        value={value}
        onChange={(e) => onChange(e.target.value as V)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function TweakText({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="twk-row">
      <div className="twk-lbl">
        <span>{label}</span>
      </div>
      <input
        className="twk-field"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function TweaksPanel() {
  const [tweaks, setTweak] = useTweaks();
  const { data, setTopLevel, reset } = useWedding();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button className="tweaks-launcher" title="Customize" onClick={() => setOpen(true)}>
        {I.settings}
      </button>
    );
  }

  const set = <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => setTweak(key, value);

  return (
    <div className="twk-panel">
      <div className="twk-hd">
        <b>Tweaks</b>
        <button className="twk-x" onClick={() => setOpen(false)}>
          ✕
        </button>
      </div>
      <div className="twk-body">
        <TweakSection label="Appearance">
          <TweakRadio
            label="Theme"
            value={tweaks.theme}
            onChange={(v) => set("theme", v)}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
          <TweakSelect
            label="Color palette"
            value={tweaks.palette}
            onChange={(v) => set("palette", v)}
            options={[
              { value: "pastel", label: "Pastel (blush / sky / butter)" },
              { value: "terracotta", label: "Terracotta & butter" },
              { value: "sageMist", label: "Sage mist" },
              { value: "navyBlush", label: "Navy & blush" },
            ]}
          />
          <TweakSelect
            label="Font pair"
            value={tweaks.fontPair}
            onChange={(v) => set("fontPair", v)}
            options={[
              { value: "romantic", label: "Romantic — Fraunces + Instrument" },
              { value: "classic", label: "Classic — Playfair + DM Sans" },
              { value: "modern", label: "Modern — Fraunces + DM Sans" },
            ]}
          />
          <TweakRadio
            label="Density"
            value={tweaks.density}
            onChange={(v) => set("density", v)}
            options={[
              { value: "cozy", label: "Cozy" },
              { value: "compact", label: "Compact" },
            ]}
          />
        </TweakSection>
        <TweakSection label="Couple">
          <TweakText
            label="Partner A"
            value={data.couple.partnerA}
            onChange={(v) => {
              void setTopLevel("couple", { ...data.couple, partnerA: v });
            }}
          />
          <TweakText
            label="Partner B"
            value={data.couple.partnerB}
            onChange={(v) => {
              void setTopLevel("couple", { ...data.couple, partnerB: v });
            }}
          />
        </TweakSection>
        <TweakSection label="Data">
          <button
            type="button"
            className="twk-btn"
            onClick={() => {
              if (confirm("Reset all data to the seed example?")) {
                void reset();
              }
            }}
          >
            Reset to sample data
          </button>
        </TweakSection>
      </div>
    </div>
  );
}
