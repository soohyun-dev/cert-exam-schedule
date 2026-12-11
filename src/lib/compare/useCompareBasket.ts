"use client";

import { useCallback } from "react";
import type { SavedItem } from "../utils/savedList";
import { createSavedListStore } from "../utils/useSavedList";
import { parseBasket, toggleBasket } from "./basket";

const store = createSavedListStore("cert-exam-schedule:compare-basket:v1", parseBasket);
const EMPTY: SavedItem[] = [];

export function useCompareBasket() {
  const items = store.useItems() ?? EMPTY;
  const toggle = useCallback((item: SavedItem) => store.write(toggleBasket(store.read(), item)), []);
  const replace = useCallback((next: SavedItem[]) => store.write(next), []);
  const clear = useCallback(() => store.write([]), []);
  return { items, toggle, replace, clear };
}
