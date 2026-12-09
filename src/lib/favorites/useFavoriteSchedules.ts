"use client";

import { useEffect, useState } from "react";
import type { FavoriteScheduleIndex } from "../data/repository";
import type { ExamRound } from "../data/types";

const INDEX_PATH = "/api/favorite-schedules";

/** 한 페이지에서 여러 번 불러도 한 번만 받는다 */
let indexRequest: Promise<FavoriteScheduleIndex> | null = null;

function loadIndex(): Promise<FavoriteScheduleIndex> {
  indexRequest ??= fetch(INDEX_PATH).then((response) => {
    if (!response.ok) throw new Error(`즐겨찾기 일정 색인 ${response.status}`);
    return response.json() as Promise<FavoriteScheduleIndex>;
  });
  indexRequest.catch(() => {
    indexRequest = null; // 실패하면 다음에 다시 시도
  });
  return indexRequest;
}

export interface FavoriteScheduleLookup {
  roundsOf(slug: string): ExamRound[];
  jmCdOf(slug: string): string | null;
}

export type FavoriteSchedules = { state: "loading" } | { state: "error" } | ({ state: "ready" } & FavoriteScheduleLookup);

/** 압축 색인 → 종목별 조회 */
export function lookupOf(index: FavoriteScheduleIndex): FavoriteScheduleLookup {
  return {
    roundsOf: (slug) => (index.bySlug[slug]?.rounds ?? []).map((i) => index.rounds[i]),
    jmCdOf: (slug) => index.bySlug[slug]?.jmCd ?? null,
  };
}

/** 즐겨찾기가 있을 때만 일정 색인을 받아 종목별 회차를 돌려준다 */
export function useFavoriteSchedules(isNeeded: boolean): FavoriteSchedules {
  const [index, setIndex] = useState<FavoriteScheduleIndex | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isNeeded || index) return;
    let isCurrent = true;
    loadIndex()
      .then((loaded) => isCurrent && setIndex(loaded))
      .catch(() => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [isNeeded, index]);

  if (index) return { state: "ready", ...lookupOf(index) };
  return hasFailed ? { state: "error" } : { state: "loading" };
}
