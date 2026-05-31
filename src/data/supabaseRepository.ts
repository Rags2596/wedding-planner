import { supabase } from "./supabaseClient";
import type { LoadResult, WeddingRepository } from "./repository";
import type {
  CollectionKey,
  Couple,
  ItemId,
  ItemOf,
  OnboardingPayload,
  PaletteColor,
  WeddingData,
  WeddingEvent,
} from "./types";

/**
 * Supabase-backed repository — the production data layer.
 *
 * Mirrors the old Express + SQLite model: one table per collection (`wp_<key>`),
 * each row `(id, seq, data jsonb)`, plus a `wp_settings` key/value table for
 * scalar config (couple, budgetTotal, onboarded). There is a single shared
 * wedding "world"; any authenticated user has full access (enforced by RLS in
 * `supabase/schema.sql`).
 */

const COLLECTIONS: CollectionKey[] = [
  "venues",
  "budget",
  "vendors",
  "todos",
  "inspiration",
  "palette",
  "guests",
  "tables",
  "events",
  "menus",
  "playlist",
  "gifts",
];

/** Collections whose `id` is numeric (seating tables) rather than a string. */
const NUMERIC_ID_COLLECTIONS = new Set<CollectionKey>(["tables"]);

const tableFor = (key: CollectionKey) => `wp_${key}`;

function coerceId(key: CollectionKey, id: string | number): string | number {
  return NUMERIC_ID_COLLECTIONS.has(key) ? Number(id) : String(id);
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

const DEFAULT_COUPLE: Couple = {
  partnerA: "",
  partnerB: "",
  date: "",
  venueCity: "",
  events: [],
};

const DEFAULT_PALETTE: Omit<PaletteColor, "id">[] = [
  { name: "Blush rose", hex: "#f6d9d6" },
  { name: "Dusty sky", hex: "#cfe0ee" },
  { name: "Butter yellow", hex: "#f7ecc6" },
  { name: "Sage", hex: "#d4ddc7" },
  { name: "Soft lavender", hex: "#dcd4e4" },
  { name: "Warm terracotta", hex: "#e8b4ae" },
];

/** Throws on Supabase errors so the provider's catch surfaces them to the UI. */
function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

async function getSettings(): Promise<Record<string, unknown>> {
  const rows = check(await supabase.from("wp_settings").select("key, value"));
  const map: Record<string, unknown> = {};
  for (const row of rows ?? []) map[row.key] = row.value;
  return map;
}

async function setSetting(key: string, value: unknown): Promise<void> {
  check(
    await supabase.from("wp_settings").upsert({ key, value }, { onConflict: "key" }).select(),
  );
}

async function listCollection<K extends CollectionKey>(key: K): Promise<ItemOf<K>[]> {
  const rows = check(await supabase.from(tableFor(key)).select("data").order("seq"));
  return (rows ?? []).map((r: { data: ItemOf<K> }) => r.data);
}

async function loadAll(): Promise<WeddingData> {
  const settings = await getSettings();
  const lists = await Promise.all(COLLECTIONS.map((key) => listCollection(key)));
  const collections = Object.fromEntries(
    COLLECTIONS.map((key, i) => [key, lists[i]]),
  ) as Pick<WeddingData, CollectionKey>;

  return {
    couple: (settings.couple as Couple) ?? DEFAULT_COUPLE,
    budgetTotal: (settings.budgetTotal as number) ?? 0,
    ...collections,
  };
}

async function clearCollection(key: CollectionKey): Promise<void> {
  // `seq` (identity, >= 1) exists on every row, so this matches all of them.
  check(await supabase.from(tableFor(key)).delete().gte("seq", 0));
}

async function replaceCollection<K extends CollectionKey>(
  key: K,
  items: ItemOf<K>[],
): Promise<void> {
  await clearCollection(key);
  if (items.length === 0) return;
  const rows = items.map((item) => ({
    id: coerceId(key, (item as { id: string | number }).id),
    data: item,
  }));
  check(await supabase.from(tableFor(key)).insert(rows).select());
}

export const supabaseRepository: WeddingRepository = {
  async load(): Promise<LoadResult> {
    const settings = await getSettings();
    return {
      onboarded: (settings.onboarded as boolean) ?? false,
      data: await loadAll(),
    };
  },

  async reset(): Promise<LoadResult> {
    for (const key of COLLECTIONS) await clearCollection(key);
    check(await supabase.from("wp_settings").delete().gte("seq", 0));
    return { onboarded: false, data: await loadAll() };
  },

  async onboard(payload: OnboardingPayload): Promise<LoadResult> {
    await setSetting("couple", {
      partnerA: payload.partnerA,
      partnerB: payload.partnerB,
      date: payload.date,
      venueCity: payload.venueCity,
      events: payload.events,
    } satisfies Couple);
    await setSetting("budgetTotal", payload.budgetTotal);

    await replaceCollection(
      "palette",
      DEFAULT_PALETTE.map((c) => ({ ...c, id: uid("c") })),
    );
    await replaceCollection("todos", []);
    await replaceCollection("events", (payload.eventDefs ?? []) as WeddingEvent[]);

    await setSetting("onboarded", true);

    return { onboarded: true, data: await loadAll() };
  },

  async setTopLevel<K extends "couple" | "budgetTotal">(key: K, value: WeddingData[K]) {
    await setSetting(key, value);
  },

  async addItem<K extends CollectionKey>(key: K, item: ItemOf<K>) {
    check(
      await supabase
        .from(tableFor(key))
        .insert({ id: coerceId(key, (item as { id: string | number }).id), data: item })
        .select(),
    );
  },

  async updateItem<K extends CollectionKey>(key: K, id: ItemId<K>, patch: Partial<ItemOf<K>>) {
    const realId = coerceId(key, id as string | number);
    const existing = check(
      await supabase.from(tableFor(key)).select("data").eq("id", realId).maybeSingle(),
    ) as { data: Record<string, unknown> } | null;
    if (!existing) return;
    const current = existing.data;
    const next = { ...current, ...(patch as object), id: current.id };
    check(await supabase.from(tableFor(key)).update({ data: next }).eq("id", realId).select());
  },

  async removeItem<K extends CollectionKey>(key: K, id: ItemId<K>) {
    check(
      await supabase
        .from(tableFor(key))
        .delete()
        .eq("id", coerceId(key, id as string | number))
        .select(),
    );
  },

  async replaceCollection<K extends CollectionKey>(key: K, items: ItemOf<K>[]) {
    await replaceCollection(key, items);
  },
};
