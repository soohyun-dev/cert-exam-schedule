import type { YearSeason } from "../data/repository";
import type { Grade, IsoDate, Period } from "../data/types";
import type { RoundGroup } from "../schedule/roundGroups";
import { PRACTICAL_ONLY_ROUND, roundNameOf } from "../schedule/roundName";
import { stagesOf } from "../schedule/stages";

/*
 * 한 장 포스터: 국가기술자격 등급별 정기 회차의 접수·시험 기간을 1~12월 위에 막대로.
 * 공고 전 등급은 직전 해 같은 회차를 "예상"으로 그린다(공고 전 예상 시기 규칙과 같음, 회색으로 구분).
 * 실기 단독 회차는 일부 수험생만 보므로 뺀다.
 */
export type PosterBarKind = "firstRegistration" | "firstExam" | "secondRegistration" | "secondExam";

export const POSTER_BAR_LABEL: Record<PosterBarKind, string> = {
  firstRegistration: "필기 접수",
  firstExam: "필기 시험",
  secondRegistration: "실기 접수",
  secondExam: "실기·면접 시험",
};

export interface PosterBar {
  kind: PosterBarKind;
  /** 그해 1월 1일 = 0, 12월 31일 끝 = 1 */
  from: number;
  to: number;
  /** 실제 기간 (예상이면 직전 해 날짜) */
  period: Period;
}

export interface PosterRow {
  key: string;
  roundName: string;
  bars: PosterBar[];
}

export interface PosterSection {
  label: string;
  /** 공고 전이라 직전 해 일정으로 그린 예상 */
  isEstimated: boolean;
  rows: PosterRow[];
}

/** 포스터에 싣는 등급 (기사 묶음이 산업기사를 함께 담는다) */
const POSTER_GRADES: { grade: Grade; label: string }[] = [
  { grade: "기술사", label: "기술사" },
  { grade: "기능장", label: "기능장" },
  { grade: "기사", label: "기사·산업기사" },
  { grade: "기능사", label: "기능사" },
];

const MS_PER_DAY = 86_400_000;

/** 날짜를 그해 안의 위치(0~1)로. 연도는 무시해 예상(직전 해 날짜)도 같은 자리에 놓는다 */
export function yearFraction(date: IsoDate, endOfDay = false): number {
  const year = Number(date.slice(0, 4));
  const start = Date.UTC(year, 0, 1);
  const days = (Date.UTC(year + 1, 0, 1) - start) / MS_PER_DAY;
  const dayIndex = (Date.parse(`${date}T00:00:00Z`) - start) / MS_PER_DAY;
  return (dayIndex + (endOfDay ? 1 : 0)) / days;
}

const barOf = (kind: PosterBarKind, period: Period | null | undefined): PosterBar[] =>
  period ? [{ kind, from: yearFraction(period.start), to: yearFraction(period.end, true), period }] : [];

function rowOf(group: RoundGroup): PosterRow {
  const [first, second] = stagesOf(group.round);
  const regularOf = (stage: typeof first | undefined) => stage?.registrations.find((registration) => !registration.isExtra)?.period;
  return {
    key: group.key,
    roundName: roundNameOf(group.round.round),
    bars: [
      ...barOf("firstRegistration", regularOf(first)),
      ...barOf("firstExam", first?.exam),
      ...barOf("secondRegistration", regularOf(second)),
      ...barOf("secondExam", second?.exam),
    ],
  };
}

const isRegularRound = (group: RoundGroup) => group.round.round !== PRACTICAL_ONLY_ROUND;

export function posterSections(season: YearSeason, previousSeason: YearSeason | null): PosterSection[] {
  return POSTER_GRADES.flatMap(({ grade, label }) => {
    const announced = season.grades.find((entry) => entry.grade === grade)?.groups.filter(isRegularRound) ?? [];
    const estimated = announced.length === 0 ? (previousSeason?.grades.find((entry) => entry.grade === grade)?.groups.filter(isRegularRound) ?? []) : [];
    const groups = announced.length > 0 ? announced : estimated;
    if (groups.length === 0) return [];
    return [{ label, isEstimated: announced.length === 0, rows: groups.map(rowOf) }];
  });
}

/** 저장할 때 쓰는 파일 이름 ("2027 자격증 시험일정 pdf" 같은 검색어와 맞춤) */
export const posterFileName = (year: number) => `${year}_자격증_시험일정_시험모아.png`;
export const posterImagePath = (year: number) => `/schedule/${year}/poster.png`;
export const posterPagePath = (year: number) => `/schedule/${year}/poster`;
