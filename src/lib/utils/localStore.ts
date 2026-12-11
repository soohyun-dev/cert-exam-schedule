"use client";

import { useSyncExternalStore } from "react";

export interface LocalStore<T> {
  /** 서버 HTML에선 저장소를 읽을 수 없어 null */
  useValue(): T | null;
  read(): T;
  write(value: T): void;
}

/**
 * localStorage 한 칸에 둔 값(종목 목록·플래너 등)의 저장소. 같은 탭의 다른 컴포넌트와 다른 탭에 바뀐 걸 알린다.
 * 로그인·서버 저장 없음. 형식이 바뀌면 key의 v 번호를 올린다.
 */
export function createLocalStore<T>(key: string, parse: (raw: string | null) => T): LocalStore<T> {
  const changeEvent = `${key}:change`;
  let cachedRaw: string | null = null;
  let cachedValue: T | undefined;

  const readRaw = (): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null; // 사파리 개인정보 보호 모드 등 저장소를 못 쓰는 환경
    }
  };

  /** useSyncExternalStore는 같은 값이면 같은 참조를 원하므로 원문이 같을 때 캐시를 돌려준다 */
  const read = (): T => {
    const raw = readRaw();
    if (cachedValue === undefined || raw !== cachedRaw) {
      cachedRaw = raw;
      cachedValue = parse(raw);
    }
    return cachedValue;
  };

  const subscribe = (onChange: () => void) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) onChange(); // 다른 탭에서 바꾼 경우
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(changeEvent, onChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(changeEvent, onChange);
    };
  };

  const write = (value: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
    window.dispatchEvent(new Event(changeEvent));
  };

  return {
    useValue: () => useSyncExternalStore(subscribe, read, () => null),
    read,
    write,
  };
}
