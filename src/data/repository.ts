import type {
  CollectionKey,
  ItemId,
  ItemOf,
  OnboardingPayload,
  WeddingData,
} from "./types";

export interface LoadResult {
  onboarded: boolean;
  data: WeddingData;
}

/**
 * WeddingRepository is the data-access contract used by the app.
 *
 * The UI layer only sees this interface — swap the implementation
 * (IndexedDB, HTTP, gRPC, etc.) without touching any pages or hooks.
 */
export interface WeddingRepository {
  load(): Promise<LoadResult>;
  reset(): Promise<LoadResult>;
  onboard(payload: OnboardingPayload): Promise<LoadResult>;

  setTopLevel<K extends "couple" | "budgetTotal">(key: K, value: WeddingData[K]): Promise<void>;
  addItem<K extends CollectionKey>(key: K, item: ItemOf<K>): Promise<void>;
  updateItem<K extends CollectionKey>(
    key: K,
    id: ItemId<K>,
    patch: Partial<ItemOf<K>>,
  ): Promise<void>;
  removeItem<K extends CollectionKey>(key: K, id: ItemId<K>): Promise<void>;
  replaceCollection<K extends CollectionKey>(key: K, items: ItemOf<K>[]): Promise<void>;
}
