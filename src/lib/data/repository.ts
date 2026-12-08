import { cache } from "react";
import { fetchExamRounds, fetchQualifications, oldest } from "./api";
import type { ExamRound, Qualification } from "./types";

/** 하루 1번 갱신. route의 `export const revalidate`와 같은 값으로 유지한다. */
const REVALIDATE_SECONDS = 86400;
const DAILY_CACHE: RequestInit = { next: { revalidate: REVALIDATE_SECONDS } };

/*
 * 실패하면 예외를 그대로 던진다. ISR 재생성 중 예외가 나면 Next.js가
 * 마지막으로 성공한 페이지를 계속 제공하므로, 빈 데이터로 덮어쓰지 않는다.
 */

export const getQualifications = cache(async (): Promise<Qualification[]> => {
  const { data } = await fetchQualifications({ init: DAILY_CACHE });
  return data;
});

export const getQualificationBySlug = cache(async (slug: string): Promise<Qualification | null> => {
  const qualifications = await getQualifications();
  return qualifications.find((q) => q.slug === slug) ?? null;
});

export interface YearSchedule {
  year: number;
  rounds: ExamRound[];
}

export interface ExamSchedule {
  years: YearSchedule[];
  /** 가장 오래된 응답 시각 (ISO) */
  fetchedAt: string;
}

/** 올해와 내년 일정 */
export const getExamSchedule = cache(async (jmCd: string, thisYear: number): Promise<ExamSchedule> => {
  const years = [thisYear, thisYear + 1];
  const results = await Promise.all(years.map((year) => fetchExamRounds({ year, jmCd }, { init: DAILY_CACHE })));
  return {
    years: results.map((result, i) => ({ year: years[i], rounds: result.data })),
    fetchedAt: oldest(results.map((result) => result.fetchedAt)),
  };
});

/** URL 파라미터의 한글 slug 복원 (인코딩된 채로 들어올 수 있음) */
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
