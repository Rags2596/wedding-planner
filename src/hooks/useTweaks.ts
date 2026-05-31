import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";
export type Density = "cozy" | "compact";
export type PaletteKey = "pastel" | "terracotta" | "sageMist" | "navyBlush";
export type FontPairKey = "romantic" | "classic" | "modern";

export interface Tweaks {
  theme: Theme;
  palette: PaletteKey;
  fontPair: FontPairKey;
  density: Density;
}

const TWEAK_STORAGE_KEY = "wedding-planner-tweaks-v2";

const DEFAULTS: Tweaks = {
  theme: "light",
  palette: "pastel",
  fontPair: "romantic",
  density: "cozy",
};

export const PALETTES: Record<
  PaletteKey,
  {
    blush: string;
    sky: string;
    butter: string;
    sage: string;
    lavender: string;
    rose: string;
    accent: string;
  }
> = {
  pastel: { blush: "#f6d9d6", sky: "#cfe0ee", butter: "#f7ecc6", sage: "#d4ddc7", lavender: "#dcd4e4", rose: "#d99a93", accent: "#d99a93" },
  terracotta: { blush: "#f0c8b8", sky: "#e8d5b8", butter: "#f5e4c2", sage: "#c4c9a8", lavender: "#e8c8c0", rose: "#c87d5e", accent: "#c87d5e" },
  sageMist: { blush: "#e8ded0", sky: "#d4e0d2", butter: "#ede4c9", sage: "#b8c5a6", lavender: "#d0d8c8", rose: "#8ba87a", accent: "#7a9a6f" },
  navyBlush: { blush: "#f0ced1", sky: "#c8d0e0", butter: "#f0e4cc", sage: "#d0d5c5", lavender: "#d4cde0", rose: "#a8627a", accent: "#3e4a6b" },
};

export const FONT_PAIRS: Record<FontPairKey, { serif: string; sans: string; script: string }> = {
  romantic: { serif: "Fraunces", sans: "Instrument Sans", script: "Caveat" },
  classic: { serif: "Playfair Display", sans: "DM Sans", script: "Caveat" },
  modern: { serif: "Fraunces", sans: "DM Sans", script: "Caveat" },
};

function loadInitial(): Tweaks {
  try {
    const raw = localStorage.getItem(TWEAK_STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Tweaks>) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function useTweaks(): [Tweaks, <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => void] {
  const [values, setValues] = useState<Tweaks>(loadInitial);

  useEffect(() => {
    document.documentElement.dataset.theme = values.theme;
    document.documentElement.dataset.density = values.density;
    const p = PALETTES[values.palette];
    const root = document.documentElement.style;
    root.setProperty("--blush", p.blush);
    root.setProperty("--sky", p.sky);
    root.setProperty("--butter", p.butter);
    root.setProperty("--sage", p.sage);
    root.setProperty("--lavender", p.lavender);
    root.setProperty("--rose", p.rose);
    root.setProperty("--accent", p.accent);
    const f = FONT_PAIRS[values.fontPair];
    root.setProperty("--serif", `"${f.serif}", Georgia, serif`);
    root.setProperty("--sans", `"${f.sans}", -apple-system, sans-serif`);
    root.setProperty("--script", `"${f.script}", cursive`);
  }, [values]);

  const setTweak = useCallback(<K extends keyof Tweaks>(key: K, value: Tweaks[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(TWEAK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // localStorage quota / private mode — ignore
      }
      return next;
    });
  }, []);

  return [values, setTweak];
}
