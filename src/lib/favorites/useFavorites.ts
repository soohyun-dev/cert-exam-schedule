"use client";

import { useCallback } from "react";
import { createLocalStore } from "../utils/localStore";
import { hasFavorite, parseFavorites, toggleFavorite, type FavoriteItem } from "./favorites";

const store = createLocalStore("cert-exam-schedule:favorites:v1", parseFavorites);
const EMPTY: FavoriteItem[] = [];

export interface FavoritesState {
  favorites: FavoriteItem[];
  /** 서버 HTML에선 저장소를 읽을 수 없어 false. 그동안은 자리표시를 보여준다 */
  isReady: boolean;
  isFavorite(slug: string): boolean;
  toggle(item: FavoriteItem): void;
}

export function useFavorites(): FavoritesState {
  const favorites = store.useValue();
  const list = favorites ?? EMPTY;
  const isFavorite = useCallback((slug: string) => hasFavorite(list, slug), [list]);
  const toggle = useCallback((item: FavoriteItem) => store.write(toggleFavorite(store.read(), item)), []);
  return { favorites: list, isReady: favorites !== null, isFavorite, toggle };
}
