import type { Grade, Qualification } from "../data/types";
import type { StatsEntry, StatsSnapshot, YearCounts } from "./types";

export type CountBasis = "필기" | "실기";
export type RankingOrder = "examinees" | "passRateHigh" | "passRateLow";

/** 합격률 순위에 넣을 최소 응시자 수. 응시자가 몇 명뿐인 종목은 합격률이 0%·100%로 튀어서 뺀다 */
export const MIN_EXAMINEES_FOR_PASS_RATE = 100;

export interface RankingEntry {
  jmCd: string;
  name: string;
  slug: string;
  grade: Grade;
  /** 순위 기준 응시자 수: 필기, 필기가 없는 종목은 실기 */
  examinees: number;
  basis: CountBasis;
  previousExaminees: number | null;
  writtenPassRate: number | null;
  /** 실기 합격률 = 최종 합격률 */
  practicalPassRate: number | null;
}

export function countsFor(series: YearCounts[] | null, year: number): YearCounts | null {
  return series?.find((s) => s.year === year) ?? null;
}

export function passRate(counts: YearCounts | null): number | null {
  return counts && counts.examinees > 0 ? counts.passed / counts.examinees : null;
}

/** 순위에 쓸 응시자 수. 필기 응시자가 있으면 필기, 없으면 실기 */
export function headlineExaminees(entry: StatsEntry, year: number): { examinees: number; basis: CountBasis } | null {
  const written = countsFor(entry.written, year)?.examinees ?? 0;
  if (written > 0) return { examinees: written, basis: "필기" };
  const practical = countsFor(entry.practical, year)?.examinees ?? 0;
  return practical > 0 ? { examinees: practical, basis: "실기" } : null;
}

function previousExaminees(entry: StatsEntry, year: number, basis: CountBasis): number | null {
  const series = basis === "필기" ? entry.written : entry.practical;
  const counts = countsFor(series, year - 1);
  return counts && counts.examinees > 0 ? counts.examinees : null;
}

/** 응시자 많은 순 전체 순위. 그해 응시자가 없는 종목은 뺀다 */
export function buildRanking(qualifications: Qualification[], snapshot: StatsSnapshot, year: number): RankingEntry[] {
  return qualifications
    .flatMap((qualification): RankingEntry[] => {
      const entry = snapshot.items[qualification.jmCd];
      const headline = entry && headlineExaminees(entry, year);
      if (!entry || !headline) return [];
      return [
        {
          jmCd: qualification.jmCd,
          name: qualification.name,
          slug: qualification.slug,
          grade: qualification.grade,
          ...headline,
          previousExaminees: previousExaminees(entry, year, headline.basis),
          writtenPassRate: passRate(countsFor(entry.written, year)),
          practicalPassRate: passRate(countsFor(entry.practical, year)),
        },
      ];
    })
    .sort((a, b) => b.examinees - a.examinees || a.name.localeCompare(b.name, "ko"));
}

/** 정렬 기준과 등급으로 고른 목록 */
export function sortRanking(entries: RankingEntry[], order: RankingOrder, grade: Grade | null = null): RankingEntry[] {
  const byGrade = grade ? entries.filter((e) => e.grade === grade) : entries;
  if (order === "examinees") return byGrade;

  const direction = order === "passRateHigh" ? -1 : 1;
  return byGrade
    .filter((e) => e.practicalPassRate !== null && e.examinees >= MIN_EXAMINEES_FOR_PASS_RATE)
    .sort((a, b) => direction * (a.practicalPassRate! - b.practicalPassRate!) || b.examinees - a.examinees);
}

/** 응시자 순위에서 몇 위인지 (전체, 같은 등급) */
export function rankOf(entries: RankingEntry[], jmCd: string): { overall: number; inGrade: number; gradeTotal: number } | null {
  const index = entries.findIndex((e) => e.jmCd === jmCd);
  if (index === -1) return null;
  const sameGrade = entries.filter((e) => e.grade === entries[index].grade);
  return { overall: index + 1, inGrade: sameGrade.findIndex((e) => e.jmCd === jmCd) + 1, gradeTotal: sameGrade.length };
}

/**
 * 순위표 막대 길이(0~1). 응시자 순은 목록에서 가장 많은 종목 대비, 합격률 순은 최종 합격률 그대로.
 * 막대는 지금 정렬 기준만 그려 한눈에 순위를 읽게 한다.
 */
export function rankingBarRatio(entry: RankingEntry, order: RankingOrder, maxExaminees: number): number {
  if (order === "examinees") return maxExaminees > 0 ? entry.examinees / maxExaminees : 0;
  return entry.practicalPassRate ?? 0;
}
