import { readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { oldest } from "./api";
import { getEntry, parseSnapshot, type Snapshot } from "./snapshot";
import { COMMON_ALIASES, type SearchItem } from "../search/searchQualifications";
import { toCalendarEvents, type CalendarEvent } from "../calendar/events";
import { buildRoundGroups, type RoundGroup } from "../schedule/roundGroups";
import { SITE } from "../site";
import { POPULAR_QUALIFICATIONS } from "./popular";
import type { ExamRound, Qualification } from "./types";

/*
 * 사이트는 GitHub Actions가 커밋한 data/snapshot.json만 읽는다 (빌드 때 API 호출 없음).
 * 데이터 갱신 = 스냅샷 커밋 → Vercel 재배포.
 */
const SNAPSHOT_PATH = path.join(process.cwd(), "data", "snapshot.json");

const loadSnapshot = cache((): Snapshot => parseSnapshot(readFileSync(SNAPSHOT_PATH, "utf8")));

/** 마지막 전체 갱신 시각 (ISO) */
export function getRefreshedAt(): string {
  return loadSnapshot().refreshedAt;
}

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

/** 올해·내년의 회차 묶음 (메인 화면용) */
export function getRoundGroups(thisYear: number): RoundGroup[] {
  const snapshot = loadSnapshot();
  const entries = snapshot.qualifications.map((qualification) => ({
    qualification,
    rounds: [thisYear, thisYear + 1].flatMap((year) => getEntry(snapshot, qualification.jmCd, year)?.rounds ?? []),
  }));
  return buildRoundGroups(entries, POPULAR_QUALIFICATIONS);
}

/** 검색용 종목 목록 (클라이언트로 보내므로 필요한 필드만) */
export function getSearchItems(): SearchItem[] {
  return getQualifications().map(({ name, slug, grade }) => {
    const popularity = POPULAR_QUALIFICATIONS.indexOf(name);
    return {
      name,
      slug,
      grade,
      ...(COMMON_ALIASES[name] && { aliases: COMMON_ALIASES[name] }),
      ...(popularity >= 0 && { popularity }),
    };
  });
}

export function examPagePath(slug: string): string {
  return `/exam/${encodeURIComponent(slug)}`;
}

export function calendarFeedPath(slug: string): string {
  return `/api/ics/${encodeURIComponent(slug)}`;
}

/** 종목의 올해·내년 일정을 캘린더 일정으로 */
export function getCalendarEvents(qualification: Qualification, thisYear: number): CalendarEvent[] {
  const rounds = getExamSchedule(qualification.jmCd, thisYear).years.flatMap((y) => y.rounds);
  return toCalendarEvents(qualification, rounds, { pageUrl: `${SITE.url}${examPagePath(qualification.slug)}` });
}

/** URL 파라미터의 한글 slug 복원 (인코딩된 채로 들어올 수 있음) */
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
