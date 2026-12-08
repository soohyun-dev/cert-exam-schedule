import { readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { oldest } from "./api";
import { getEntry, parseSnapshot, type Snapshot } from "./snapshot";
import type { ExamRound, Qualification } from "./types";

/*
 * 사이트는 GitHub Actions가 커밋한 data/snapshot.json만 읽는다 (빌드 때 API 호출 없음).
 * 데이터 갱신 = 스냅샷 커밋 → Vercel 재배포.
 */
const SNAPSHOT_PATH = path.join(process.cwd(), "data", "snapshot.json");

const loadSnapshot = cache((): Snapshot => parseSnapshot(readFileSync(SNAPSHOT_PATH, "utf8")));

export function getQualifications(): Qualification[] {
  return loadSnapshot().qualifications;
}

export function getQualificationBySlug(slug: string): Qualification | null {
  return getQualifications().find((q) => q.slug === slug) ?? null;
}

export interface YearSchedule {
  year: number;
  rounds: ExamRound[];
  /** 조회에 실패했고 예전 데이터도 없음 ("미공고"와 구분) */
  isUnavailable: boolean;
}

export interface ExamSchedule {
  years: YearSchedule[];
  /** 표시할 데이터 중 가장 오래된 받은 시각 (ISO) */
  fetchedAt: string;
}

/** 올해와 내년 일정 */
export function getExamSchedule(jmCd: string, thisYear: number): ExamSchedule {
  const snapshot = loadSnapshot();
  const years = [thisYear, thisYear + 1].map((year) => {
    const entry = getEntry(snapshot, jmCd, year);
    return {
      year,
      rounds: entry?.rounds ?? [],
      isUnavailable: entry?.unavailable === true,
      fetchedAt: entry?.fetchedAt ?? snapshot.refreshedAt,
    };
  });
  return {
    years: years.map(({ year, rounds, isUnavailable }) => ({ year, rounds, isUnavailable })),
    fetchedAt: oldest(years.map((y) => y.fetchedAt)),
  };
}

/** URL 파라미터의 한글 slug 복원 (인코딩된 채로 들어올 수 있음) */
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
