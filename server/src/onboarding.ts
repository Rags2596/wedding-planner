import { store } from "./store.js";
import type { OnboardingPayload, PaletteColor, WeddingEvent } from "./types.js";

function uid(prefix: string): string {
  return prefix + "_" + Math.random().toString(36).slice(2, 9);
}

const DEFAULT_PALETTE: Omit<PaletteColor, "id">[] = [
  { name: "Blush rose", hex: "#f6d9d6" },
  { name: "Dusty sky", hex: "#cfe0ee" },
  { name: "Butter yellow", hex: "#f7ecc6" },
  { name: "Sage", hex: "#d4ddc7" },
  { name: "Soft lavender", hex: "#dcd4e4" },
  { name: "Warm terracotta", hex: "#e8b4ae" },
];

export function runOnboarding(payload: OnboardingPayload): void {
  store.setCouple({
    partnerA: payload.partnerA,
    partnerB: payload.partnerB,
    date: payload.date,
    venueCity: payload.venueCity,
    events: payload.events,
  });
  store.setBudgetTotal(payload.budgetTotal);

  store.replaceCollection(
    "palette",
    DEFAULT_PALETTE.map((c) => ({ ...c, id: uid("c") })),
  );

  store.replaceCollection("todos", []);

  const eventDefs: WeddingEvent[] = payload.eventDefs ?? [];
  store.replaceCollection("events", eventDefs);

  store.setOnboarded(true);
}
