"use client";

import type { FavoriteScheduleIndex } from "../data/repository";
import type { ExamRound } from "../data/types";
import { useStaticJson } from "../http/useStaticJson";

const INDEX_PATH = "/api/favorite-schedules";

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
  const index = useStaticJson<FavoriteScheduleIndex>(INDEX_PATH, isNeeded);
  return index.state === "ready" ? { state: "ready", ...lookupOf(index.data) } : index;
}
