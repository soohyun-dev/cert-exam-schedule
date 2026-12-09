import type { ExamRound, Grade, IsoDate, Period } from "../data/types";
import { buildRoundGroups, type QualificationRounds, type RoundGroup } from "./roundGroups";
import { stagesOf } from "./stages";

/**
 * 한 해 회차가 이보다 많으면 상시 시험 종목으로 본다. 정기 시험은 등급마다 1년에 3~5회이고,
 * 상시 시험(제빵기능사 등)은 40회가 넘는다. 상시 회차를 연도·등급 페이지에 다 펼치면 수십 개가 되므로 따로 모은다.
 */
export const CONTINUOUS_MIN_ROUNDS = 8;

export interface ContinuousQualification {
  name: string;
  slug: string;
  roundCount: number;
}

/** 연도·등급 페이지 한 장의 내용 */
export interface GradeSeason {
  grade: Grade;
  /** 정기 회차 묶음 (시작일 순) */
  groups: RoundGroup[];
  /** 상시 시험 종목 (이름 순) */
  continuous: ContinuousQualification[];
}

const isContinuous = ({ rounds }: QualificationRounds) => rounds.length >= CONTINUOUS_MIN_ROUNDS;

/** 회차의 가장 이른 날짜 (정렬용) */
export function firstDateOf(round: ExamRound): IsoDate | null {
  const dates = stagesOf(round).flatMap((stage) => [
    ...stage.registrations.map((r) => r.period.start),
    ...(stage.exam ? [stage.exam.start] : []),
    ...(stage.pass ? [stage.pass] : []),
  ]);
  return dates.sort()[0] ?? null;
}

const byFirstDate = (a: RoundGroup, b: RoundGroup) => (firstDateOf(a.round) ?? "").localeCompare(firstDateOf(b.round) ?? "");

/** 정기 회차 묶음 (상시 시험 종목 제외), 시작일 순 */
export function regularGroups(entries: QualificationRounds[], popularNames: string[] = []): RoundGroup[] {
  return buildRoundGroups(entries.filter((entry) => !isContinuous(entry) && entry.rounds.length > 0), popularNames).sort(byFirstDate);
}

/** 한 등급의 연도 일정: 정기 회차 묶음 + 상시 시험 종목 */
export function gradeSeason(entries: QualificationRounds[], grade: Grade, popularNames: string[] = []): GradeSeason {
  const ofGrade = entries.filter((entry) => entry.qualification.grade === grade);
  return {
    grade,
    groups: regularGroups(ofGrade, popularNames),
    continuous: ofGrade
      .filter(isContinuous)
      .map(({ qualification, rounds }) => ({ name: qualification.name, slug: qualification.slug, roundCount: rounds.length }))
      .sort((a, b) => a.name.localeCompare(b.name, "ko")),
  };
}

export interface MonthlyRegistration {
  group: RoundGroup;
  /** 예: "필기 원서접수", "1차 원서접수" */
  label: string;
  period: Period;
}

export interface RegistrationMonth {
  /** 1~12 */
  month: number;
  items: MonthlyRegistration[];
}

/** 원서접수 시작일이 그해에 있는 접수를 월별로 (예: "1월 자격증 원서접수" 검색용) */
export function registrationsByMonth(groups: RoundGroup[], year: number): RegistrationMonth[] {
  const items = groups
    .flatMap((group) => stagesOf(group.round).flatMap((stage) => stage.registrations.map((r) => ({ group, label: r.label, period: r.period }))))
    .filter((item) => item.period.start.startsWith(`${year}-`))
    .sort((a, b) => a.period.start.localeCompare(b.period.start) || a.group.title.localeCompare(b.group.title, "ko"));

  const months = new Map<number, MonthlyRegistration[]>();
  for (const item of items) {
    const month = Number(item.period.start.slice(5, 7));
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  return [...months.entries()].map(([month, monthItems]) => ({ month, items: monthItems }));
}

/** 페이지 제목용 등급 이름: 국가전문자격은 "전문자격"만으로는 검색어와 달라 풀어 쓴다 */
export function gradeTitleOf(grade: Grade): string {
  return grade === "전문자격" ? "국가전문자격" : grade;
}

/** 그 등급 일정이 공고됐는지 (정기 회차나 상시 시험 종목이 하나라도 있으면) */
export function isAnnounced(season: GradeSeason): boolean {
  return season.groups.length > 0 || season.continuous.length > 0;
}
