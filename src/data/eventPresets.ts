/**
 * Catalog of common wedding events across traditions.
 * Presented in onboarding and Settings so users aren't staring at a blank screen.
 * Users can also add custom events — this list is just a starting point.
 */

export interface EventPreset {
  id: string;
  label: string;
  hint: string;
}

export interface EventPresetGroup {
  region: string;
  events: EventPreset[];
}

export const EVENT_PRESETS: EventPresetGroup[] = [
  {
    region: "South Asian",
    events: [
      { id: "mehendi", label: "Mehendi", hint: "Henna night" },
      { id: "haldi", label: "Haldi", hint: "Turmeric ceremony" },
      { id: "sangeet", label: "Sangeet", hint: "Music & dance night" },
      { id: "hindu", label: "Hindu ceremony", hint: "Mandap / pheras" },
      { id: "baraat", label: "Baraat", hint: "Groom's procession" },
      { id: "nikah", label: "Nikah", hint: "Islamic marriage contract" },
      { id: "walima", label: "Walima", hint: "Reception by the groom's side" },
      { id: "mayun", label: "Mayun", hint: "Pakistani pre-wedding ritual" },
      { id: "gaye-holud", label: "Gaye Holud", hint: "Bengali turmeric ceremony" },
      { id: "bou-bhat", label: "Bou Bhat", hint: "Bengali reception" },
    ],
  },
  {
    region: "Western & European",
    events: [
      { id: "rehearsal-dinner", label: "Rehearsal dinner", hint: "Night before the wedding" },
      { id: "western", label: "Western ceremony", hint: "Church / vows" },
      { id: "civil", label: "Civil ceremony", hint: "Registry or courthouse" },
      { id: "reception", label: "Reception", hint: "Dinner + dance" },
      { id: "cocktail-hour", label: "Cocktail hour", hint: "Drinks between ceremony & reception" },
      { id: "greek-orthodox", label: "Greek Orthodox ceremony", hint: "Stefana crowning" },
      { id: "catholic-mass", label: "Catholic mass", hint: "Nuptial mass" },
      { id: "italian-confetti", label: "Italian confetti toss", hint: "Sugared almonds & toast" },
    ],
  },
  {
    region: "Jewish",
    events: [
      { id: "tish", label: "Tish", hint: "Groom's gathering before ceremony" },
      { id: "bedeken", label: "Bedeken", hint: "Veiling of the bride" },
      { id: "ketubah", label: "Ketubah signing", hint: "Marriage contract" },
      { id: "chuppah", label: "Chuppah ceremony", hint: "Under the wedding canopy" },
      { id: "yichud", label: "Yichud", hint: "Private moment after the ceremony" },
      { id: "hora", label: "Hora", hint: "Chair-lift dance at reception" },
    ],
  },
  {
    region: "East Asian",
    events: [
      { id: "tea-ceremony", label: "Tea ceremony", hint: "Chinese family blessing" },
      { id: "chinese-banquet", label: "Chinese banquet", hint: "Multi-course reception dinner" },
      { id: "shinto", label: "Shinto ceremony", hint: "Japanese sake sharing" },
      { id: "paebaek", label: "Paebaek", hint: "Korean family bow ceremony" },
      { id: "door-games", label: "Door games", hint: "Cantonese groom challenges" },
    ],
  },
  {
    region: "Middle Eastern & Central Asian",
    events: [
      { id: "henna-me", label: "Henna night", hint: "Middle Eastern henna ritual" },
      { id: "sofreh-aghd", label: "Sofreh Aghd", hint: "Persian ceremony spread" },
      { id: "dholki", label: "Dholki", hint: "Pre-wedding drumming night" },
      { id: "nikkah-me", label: "Nikkah", hint: "Islamic marriage contract" },
    ],
  },
  {
    region: "African",
    events: [
      { id: "traditional-ng", label: "Traditional ceremony", hint: "Nigerian introduction / engagement" },
      { id: "white-wedding", label: "White wedding", hint: "Church service" },
      { id: "melkam-melese", label: "Ethiopian ceremony", hint: "Melse / Kelekel" },
      { id: "xhosa-umembeso", label: "Umembeso", hint: "Xhosa gift-giving" },
      { id: "zulu-umabo", label: "Umabo", hint: "Zulu gift ceremony" },
    ],
  },
  {
    region: "Latin American",
    events: [
      { id: "arras", label: "Arras ceremony", hint: "Thirteen coins exchange" },
      { id: "lazo", label: "Lazo ceremony", hint: "Lasso blessing around the couple" },
      { id: "la-hora-loca", label: "La Hora Loca", hint: "The crazy hour" },
      { id: "mariachi", label: "Mariachi serenade", hint: "Live music moment" },
    ],
  },
  {
    region: "Generic",
    events: [
      { id: "engagement", label: "Engagement party", hint: "Early celebration" },
      { id: "welcome-party", label: "Welcome party", hint: "For out-of-town guests" },
      { id: "ceremony", label: "Ceremony", hint: "The main vows" },
      { id: "reception-generic", label: "Reception", hint: "Dinner + dance" },
      { id: "after-party", label: "After-party", hint: "Late-night celebration" },
      { id: "brunch", label: "Morning-after brunch", hint: "Day-after gathering" },
    ],
  },
];

/** Flat lookup so Settings / Onboarding can find a preset by id quickly. */
export function findPreset(id: string): EventPreset | undefined {
  for (const group of EVENT_PRESETS) {
    const hit = group.events.find((e) => e.id === id);
    if (hit) return hit;
  }
  return undefined;
}
