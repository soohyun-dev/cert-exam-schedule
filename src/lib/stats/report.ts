import type { Grade, Qualification } from "../data/types";
import { changeRate } from "./format";
import { countsFor, type CountBasis } from "./ranking";
import type { StatsEntry, StatsSnapshot, YearCounts } from "./types";

/*
 * 한 해 통계 리포트(/report/[year]): 전체 합계와 응시자 증감·결시율 순위.
 * 모두 한국산업인력공단 통계 API의 접수자·응시자·합격자 수로만 계산한다(추정 없음).
 */

/** 증감률 순위에 넣을 전년 최소 응시자 수. 몇십 명 규모 종목은 몇 명만 바뀌어도 수백 %로 튄다 */
export const MIN_PREVIOUS_FOR_CHANGE = 1_000;
/** 결시율 순위에 넣을 최소 접수자 수 (같은 이유) */
export const MIN_RECEIVED_FOR_NO_SHOW = 1_000;
export const REPORT_TOP_COUNT = 10;

export interface ReportTotals {
  writtenExaminees: number;
  practicalExaminees: number;
  /** 실기(기술사는 면접) 합격자 = 자격 취득자 */
  finalPassed: number;
  previous: { writtenExaminees: number; practicalExaminees: number; finalPassed: number } | null;
}

export interface ReportEntry {
  name: string;
  slug: string;
  grade: Grade;
  basis: CountBasis;
  /** 증감 순위: 올해 응시자 / 결시율 순위: 접수자 */
  count: number;
  /** 증감 순위: 전년 대비 증감률 / 결시율 순위: 결시율 */
  rate: number;
}

export interface StatsReport {
  year: number;
  totals: ReportTotals;
  growing: ReportEntry[];
  shrinking: ReportEntry[];
  noShow: ReportEntry[];
}

const sumOf = (entries: StatsEntry[], pick: (entry: StatsEntry) => number) => entries.reduce((sum, entry) => sum + pick(entry), 0);

function totalsOf(entries: StatsEntry[], year: number) {
  return {
    writtenExaminees: sumOf(entries, (entry) => countsFor(entry.written, year)?.examinees ?? 0),
    practicalExaminees: sumOf(entries, (entry) => countsFor(entry.practical, year)?.examinees ?? 0),
    finalPassed: sumOf(entries, (entry) => countsFor(entry.practical, year)?.passed ?? 0),
  };
}

/** 순위 기준 인원: 필기가 있으면 필기, 없으면 실기 (응시자 순위와 같은 기준) */
function headlineCounts(entry: StatsEntry, year: number): { basis: CountBasis; current: YearCounts; previous: YearCounts | null } | null {
  const written = countsFor(entry.written, year);
  if (written && written.examinees > 0) return { basis: "필기", current: written, previous: countsFor(entry.written, year - 1) };
  const practical = countsFor(entry.practical, year);
  if (practical && practical.examinees > 0) return { basis: "실기", current: practical, previous: countsFor(entry.practical, year - 1) };
  return null;
}

export function buildStatsReport(qualifications: Qualification[], snapshot: StatsSnapshot, year: number): StatsReport {
  const known = qualifications.flatMap((qualification) => {
    const entry = snapshot.items[qualification.jmCd];
    const headline = entry && headlineCounts(entry, year);
    return entry && headline ? [{ qualification, entry, headline }] : [];
  });
  const entries = known.map((item) => item.entry);
  const previous = totalsOf(entries, year - 1);
  const hasPrevious = previous.writtenExaminees + previous.practicalExaminees > 0;
  const base = ({ qualification, headline }: (typeof known)[number]) => ({ name: qualification.name, slug: qualification.slug, grade: qualification.grade, basis: headline.basis });

  const changes = known.flatMap((item): ReportEntry[] => {
    const previousExaminees = item.headline.previous?.examinees ?? 0;
    if (previousExaminees < MIN_PREVIOUS_FOR_CHANGE) return [];
    return [{ ...base(item), count: item.headline.current.examinees, rate: changeRate(item.headline.current.examinees, previousExaminees) ?? 0 }];
  });
  const noShow = known.flatMap((item): ReportEntry[] => {
    const { received, examinees } = item.headline.current;
    if (received < MIN_RECEIVED_FOR_NO_SHOW || examinees > received) return [];
    return [{ ...base(item), count: received, rate: (received - examinees) / received }];
  });
  const byRate = (direction: 1 | -1) => (a: ReportEntry, b: ReportEntry) => direction * (b.rate - a.rate) || a.name.localeCompare(b.name, "ko");

  return {
    year,
    totals: { ...totalsOf(entries, year), previous: hasPrevious ? previous : null },
    growing: changes.filter((entry) => entry.rate > 0).sort(byRate(1)).slice(0, REPORT_TOP_COUNT),
    shrinking: changes.filter((entry) => entry.rate < 0).sort(byRate(-1)).slice(0, REPORT_TOP_COUNT),
    noShow: noShow.sort(byRate(1)).slice(0, REPORT_TOP_COUNT),
  };
}

export const reportPagePath = (year: number) => `/report/${year}`;
export const reportImagePath = (year: number) => `/report/${year}/card.png`;
export const reportFileName = (year: number) => `${year}_자격증_통계_리포트_시험모아.png`;
