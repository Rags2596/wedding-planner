/* eslint-disable react-refresh/only-export-components -- test harness, not app code */
import { useCallback, useState, type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { render } from "@testing-library/react";
import { WeddingContext, type WeddingContextValue } from "../hooks/WeddingContext";
import type { CollectionKey, ItemId, ItemOf, WeddingData } from "../data/types";

export function makeWeddingData(overrides: Partial<WeddingData> = {}): WeddingData {
  return {
    couple: {
      partnerA: "Asha",
      partnerB: "Rahul",
      date: "2026-11-21",
      venueCity: "Brisbane",
      events: [],
    },
    budgetTotal: 50000,
    venues: [],
    budget: [],
    vendors: [],
    todos: [],
    inspiration: [],
    palette: [],
    guests: [],
    tables: [],
    events: [],
    menus: [],
    playlist: [],
    gifts: [],
    ...overrides,
  };
}

interface HarnessResult extends ReturnType<typeof render> {
  /** Latest data snapshot, updated live as the component mutates it. */
  getData: () => WeddingData;
}

function StatefulProvider({
  initial,
  dataRef,
  children,
}: {
  initial: WeddingData;
  dataRef: { current: WeddingData };
  children: ReactNode;
}) {
  const [data, setData] = useState(initial);
  dataRef.current = data;

  const update = useCallback(
    (fn: (d: WeddingData) => WeddingData) => {
      setData((d) => {
        const next = fn(d);
        dataRef.current = next;
        return next;
      });
      return Promise.resolve();
    },
    [dataRef],
  );

  const value: WeddingContextValue = {
    data,
    onboarded: true,
    error: null,
    onboard: () => Promise.resolve(),
    reset: () => Promise.resolve(),
    setTopLevel: (key, v) => update((d) => ({ ...d, [key]: v })),
    addItem: <K extends CollectionKey>(key: K, item: ItemOf<K>) =>
      update((d) => ({ ...d, [key]: [...d[key], item] })),
    updateItem: <K extends CollectionKey>(key: K, id: ItemId<K>, patch: Partial<ItemOf<K>>) =>
      update((d) => ({
        ...d,
        [key]: (d[key] as ItemOf<K>[]).map((it) =>
          (it as { id: ItemId<K> }).id === id ? Object.assign({}, it, patch) : it,
        ),
      })),
    removeItem: <K extends CollectionKey>(key: K, id: ItemId<K>) =>
      update((d) => ({
        ...d,
        [key]: (d[key] as ItemOf<K>[]).filter((it) => (it as { id: ItemId<K> }).id !== id),
      })),
    replaceCollection: <K extends CollectionKey>(key: K, items: ItemOf<K>[]) =>
      update((d) => ({ ...d, [key]: items })),
  };

  return <WeddingContext.Provider value={value}>{children}</WeddingContext.Provider>;
}

/**
 * Render `ui` inside a MemoryRouter and a stateful in-memory WeddingProvider.
 * Mutations through the context (addItem/updateItem/...) actually update state
 * and re-render, so tests can assert on resulting UI or on getData().
 */
export function renderWithWedding(
  ui: ReactNode,
  { data = {} as Partial<WeddingData> } = {},
): HarnessResult {
  const initial = makeWeddingData(data);
  const dataRef = { current: initial };
  const result = render(
    <MemoryRouter>
      <StatefulProvider initial={initial} dataRef={dataRef}>
        {ui}
      </StatefulProvider>
    </MemoryRouter>,
  );
  return Object.assign(result, { getData: () => dataRef.current });
}
