import type { LoadResult, WeddingRepository } from "./repository";
import type { CollectionKey, ItemId, ItemOf, OnboardingPayload } from "./types";

const API_BASE = "/api";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API_BASE + path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${text ? `: ${text}` : ""}`);
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return undefined as T;
  return (await res.json()) as T;
}

export const httpRepository: WeddingRepository = {
  async load() {
    return req<LoadResult>("/wedding");
  },

  async reset() {
    return req<LoadResult>("/reset", { method: "POST" });
  },

  async onboard(payload: OnboardingPayload) {
    return req<LoadResult>("/onboard", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async setTopLevel(key, value) {
    if (key === "couple") {
      await req(`/settings/couple`, { method: "PUT", body: JSON.stringify(value) });
    } else {
      await req(`/settings/budgetTotal`, {
        method: "PUT",
        body: JSON.stringify({ value }),
      });
    }
  },

  async addItem<K extends CollectionKey>(key: K, item: ItemOf<K>) {
    await req(`/${key}`, { method: "POST", body: JSON.stringify(item) });
  },

  async updateItem<K extends CollectionKey>(
    key: K,
    id: ItemId<K>,
    patch: Partial<ItemOf<K>>,
  ) {
    await req(`/${key}/${encodeURIComponent(String(id))}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  async removeItem<K extends CollectionKey>(key: K, id: ItemId<K>) {
    await req(`/${key}/${encodeURIComponent(String(id))}`, { method: "DELETE" });
  },

  async replaceCollection<K extends CollectionKey>(key: K, items: ItemOf<K>[]) {
    await req(`/${key}`, { method: "PUT", body: JSON.stringify(items) });
  },
};
