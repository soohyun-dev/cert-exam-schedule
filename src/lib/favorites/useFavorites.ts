"use client";

import { useCallback, useSyncExternalStore } from "react";
import { hasFavorite, parseFavorites, toggleFavorite, type FavoriteItem } from "./favorites";

/** 브라우저에만 저장한다(로그인·서버 저장 없음). 형식이 바뀌면 v 번호를 올린다 */
const STORAGE_KEY = "cert-exam-schedule:favorites:v1";
/** 같은 탭 안의 다른 컴포넌트(사이드바·메인 등)에 바뀐 걸 알리는 이벤트 */
const CHANGE_EVENT = "favorites-change";
const EMPTY: FavoriteItem[] = [];

let cachedRaw: string | null = null;
let cachedList: FavoriteItem[] = EMPTY;

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // 사파리 개인정보 보호 모드 등 저장소를 못 쓰는 환경
  }
}

/** useSyncExternalStore는 같은 값이면 같은 참조를 원하므로 원문이 같을 때 캐시를 돌려준다 */
function getSnapshot(): FavoriteItem[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = parseFavorites(raw);
  }
  return cachedList;
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange(); // 다른 탭에서 바꾼 경우
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function write(favorites: FavoriteItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export interface FavoritesState {
  favorites: FavoriteItem[];
  /** 서버 HTML에선 저장소를 읽을 수 없어 false. 그동안은 자리표시를 보여준다 */
  isReady: boolean;
  isFavorite(slug: string): boolean;
  toggle(item: FavoriteItem): void;
}

export function useFavorites(): FavoritesState {
  const favorites = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const list = favorites ?? EMPTY;
  const isFavorite = useCallback((slug: string) => hasFavorite(list, slug), [list]);
  const toggle = useCallback((item: FavoriteItem) => write(toggleFavorite(getSnapshot(), item)), []);
  return { favorites: list, isReady: favorites !== null, isFavorite, toggle };
}
