import { createContext } from "react";
import type {
  CollectionKey,
  ItemId,
  ItemOf,
  OnboardingPayload,
  WeddingData,
} from "../data/types";

export interface WeddingContextValue {
  data: WeddingData;
  onboarded: boolean;
  error: Error | null;

  onboard: (payload: OnboardingPayload) => Promise<void>;
  setTopLevel: <K extends "couple" | "budgetTotal">(
    key: K,
    value: WeddingData[K],
  ) => Promise<void>;
  addItem: <K extends CollectionKey>(key: K, item: ItemOf<K>) => Promise<void>;
  updateItem: <K extends CollectionKey>(
    key: K,
    id: ItemId<K>,
    patch: Partial<ItemOf<K>>,
  ) => Promise<void>;
  removeItem: <K extends CollectionKey>(key: K, id: ItemId<K>) => Promise<void>;
  replaceCollection: <K extends CollectionKey>(key: K, items: ItemOf<K>[]) => Promise<void>;
  reset: () => Promise<void>;
}

export const WeddingContext = createContext<WeddingContextValue | null>(null);
