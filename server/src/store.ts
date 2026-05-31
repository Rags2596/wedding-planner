import { db } from "./db.js";
import {
  COLLECTIONS,
  NUMERIC_ID_COLLECTIONS,
  type CollectionKey,
  type Couple,
  type WeddingData,
} from "./types.js";

function getSetting<T>(key: string, fallback: T): T {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  if (!row) return fallback;
  return JSON.parse(row.value) as T;
}

function setSetting(key: string, value: unknown): void {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, JSON.stringify(value));
}

function listCollection<T>(key: CollectionKey): T[] {
  const rows = db.prepare(`SELECT data FROM ${key} ORDER BY rowid`).all() as { data: string }[];
  return rows.map((r) => JSON.parse(r.data) as T);
}

function coerceId(key: CollectionKey, id: string | number): string | number {
  return NUMERIC_ID_COLLECTIONS.has(key) ? Number(id) : String(id);
}

const DEFAULT_COUPLE: Couple = {
  partnerA: "",
  partnerB: "",
  date: "",
  venueCity: "",
  events: [],
};

export const store = {
  isOnboarded(): boolean {
    return getSetting<boolean>("onboarded", false);
  },

  setOnboarded(onboarded: boolean): void {
    setSetting("onboarded", onboarded);
  },

  getCouple(): Couple {
    return getSetting<Couple>("couple", DEFAULT_COUPLE);
  },

  setCouple(c: Couple): void {
    setSetting("couple", c);
  },

  getBudgetTotal(): number {
    return getSetting<number>("budgetTotal", 0);
  },

  setBudgetTotal(n: number): void {
    setSetting("budgetTotal", n);
  },

  loadAll(): WeddingData {
    const collections = Object.fromEntries(
      COLLECTIONS.map((key) => [key, listCollection(key)]),
    ) as {
      [K in CollectionKey]: WeddingData[K];
    };
    return {
      couple: store.getCouple(),
      budgetTotal: store.getBudgetTotal(),
      ...collections,
    };
  },

  addItem(key: CollectionKey, item: { id: string | number }): void {
    db.prepare(`INSERT INTO ${key} (id, data) VALUES (?, ?)`).run(
      coerceId(key, item.id),
      JSON.stringify(item),
    );
  },

  updateItem(
    key: CollectionKey,
    id: string | number,
    patch: Record<string, unknown>,
  ): boolean {
    const realId = coerceId(key, id);
    const row = db.prepare(`SELECT data FROM ${key} WHERE id = ?`).get(realId) as
      | { data: string }
      | undefined;
    if (!row) return false;
    const current = JSON.parse(row.data) as Record<string, unknown>;
    const next = { ...current, ...patch, id: current.id };
    db.prepare(`UPDATE ${key} SET data = ? WHERE id = ?`).run(JSON.stringify(next), realId);
    return true;
  },

  removeItem(key: CollectionKey, id: string | number): boolean {
    const realId = coerceId(key, id);
    const res = db.prepare(`DELETE FROM ${key} WHERE id = ?`).run(realId);
    return res.changes > 0;
  },

  replaceCollection(key: CollectionKey, items: { id: string | number }[]): void {
    const tx = db.transaction(() => {
      db.prepare(`DELETE FROM ${key}`).run();
      const stmt = db.prepare(`INSERT INTO ${key} (id, data) VALUES (?, ?)`);
      for (const item of items) stmt.run(coerceId(key, item.id), JSON.stringify(item));
    });
    tx();
  },

  reset(): void {
    const tx = db.transaction(() => {
      db.prepare("DELETE FROM settings").run();
      for (const key of COLLECTIONS) db.prepare(`DELETE FROM ${key}`).run();
    });
    tx();
  },
};
