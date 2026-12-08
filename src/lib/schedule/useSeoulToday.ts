"use client";

import { useSyncExternalStore } from "react";
import type { IsoDate } from "../data/types";
import { toSeoulDate } from "./date";

function subscribe(onChange: () => void) {
  // 자정을 넘기면 30초 안에 반영, 탭으로 돌아왔을 때도 즉시 갱신
  const id = setInterval(onChange, 30_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * 브라우저의 현재 시각 기준 서울 날짜. 서버(정적 HTML)에서는 null.
 * 페이지는 하루 동안 캐시되므로 상태·D-day는 반드시 클라이언트에서 계산한다.
 */
export function useSeoulToday(): IsoDate | null {
  return useSyncExternalStore(
    subscribe,
    () => toSeoulDate(new Date()),
    () => null,
  );
}
