import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { repository } from "../data";
import type {
  CollectionKey,
  ItemId,
  ItemOf,
  OnboardingPayload,
  WeddingData,
} from "../data/types";
import { WeddingContext, type WeddingContextValue } from "./WeddingContext";

interface LoadedState {
  data: WeddingData;
  onboarded: boolean;
}

export function WeddingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LoadedState | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    repository
      .load()
      .then((r) => {
        if (!cancelled) setState({ data: r.data, onboarded: r.onboarded });
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onboard = useCallback(async (payload: OnboardingPayload) => {
    const r = await repository.onboard(payload);
    setState({ data: r.data, onboarded: r.onboarded });
  }, []);

  const setTopLevel = useCallback(
    async <K extends "couple" | "budgetTotal">(key: K, value: WeddingData[K]) => {
      setState((prev) => (prev ? { ...prev, data: { ...prev.data, [key]: value } } : prev));
      await repository.setTopLevel(key, value);
    },
    [],
  );

  const addItem = useCallback(async <K extends CollectionKey>(key: K, item: ItemOf<K>) => {
    setState((prev) => {
      if (!prev) return prev;
      const list = prev.data[key] as ItemOf<K>[];
      return { ...prev, data: { ...prev.data, [key]: [...list, item] } as WeddingData };
    });
    await repository.addItem(key, item);
  }, []);

  const updateItem = useCallback(
    async <K extends CollectionKey>(key: K, id: ItemId<K>, patch: Partial<ItemOf<K>>) => {
      setState((prev) => {
        if (!prev) return prev;
        const list = prev.data[key] as ItemOf<K>[];
        const next = list.map((x) => {
          if ((x as { id: ItemId<K> }).id !== id) return x;
          return { ...(x as object), ...(patch as object) } as ItemOf<K>;
        });
        return { ...prev, data: { ...prev.data, [key]: next } as WeddingData };
      });
      await repository.updateItem(key, id, patch);
    },
    [],
  );

  const removeItem = useCallback(async <K extends CollectionKey>(key: K, id: ItemId<K>) => {
    setState((prev) => {
      if (!prev) return prev;
      const list = prev.data[key] as ItemOf<K>[];
      const next = list.filter((x) => (x as { id: ItemId<K> }).id !== id);
      return { ...prev, data: { ...prev.data, [key]: next } as WeddingData };
    });
    await repository.removeItem(key, id);
  }, []);

  const replaceCollection = useCallback(
    async <K extends CollectionKey>(key: K, items: ItemOf<K>[]) => {
      setState((prev) =>
        prev ? { ...prev, data: { ...prev.data, [key]: items } as WeddingData } : prev,
      );
      await repository.replaceCollection(key, items);
    },
    [],
  );

  const reset = useCallback(async () => {
    const r = await repository.reset();
    setState({ data: r.data, onboarded: r.onboarded });
  }, []);

  const value = useMemo<WeddingContextValue | null>(() => {
    if (!state) return null;
    return {
      data: state.data,
      onboarded: state.onboarded,
      error,
      onboard,
      setTopLevel,
      addItem,
      updateItem,
      removeItem,
      replaceCollection,
      reset,
    };
  }, [
    state,
    error,
    onboard,
    setTopLevel,
    addItem,
    updateItem,
    removeItem,
    replaceCollection,
    reset,
  ]);

  if (error) {
    return (
      <div className="loading-screen">
        <div style={{ textAlign: "center" }}>
          <div style={{ marginBottom: 8 }}>Couldn&rsquo;t load your wedding</div>
          <div style={{ fontSize: 14, color: "var(--ink-muted)", fontStyle: "normal" }}>
            {error.message}
          </div>
          <div
            style={{
              fontSize: 12,
              color: "var(--ink-muted)",
              marginTop: 18,
              fontStyle: "normal",
              fontFamily: "var(--sans)",
            }}
          >
            Check the Supabase connection and that the database schema has been applied.
          </div>
        </div>
      </div>
    );
  }

  if (!value) {
    return <div className="loading-screen">Loading our day…</div>;
  }

  return <WeddingContext.Provider value={value}>{children}</WeddingContext.Provider>;
}
