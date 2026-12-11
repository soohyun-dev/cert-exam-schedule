import type { ExamRound, Grade, IsoDate, Period } from "../data/types";
import { daysBetween } from "./date";
import { buildRoundGroups, type QualificationRounds, type RoundGroup } from "./roundGroups";
import { stagesOf } from "./stages";
import { roundNameOf } from "./roundName";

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

/** 월별 원서접수 한 줄. 클라이언트 컴포넌트로 넘기므로 직렬화할 수 있는 값만 */
export interface RegistrationRow {
  key: string;
  /** 묶음 이름. 예: "기사·산업기사" */
  groupLabel: string;
  /** 예: "제1회 필기 원서접수" */
  title: string;
  /** 달력 막대용 짧은 단계 이름. 예: "필기", "필기 추가", "1차" */
  stageLabel: string;
  period: Period;
  /** 누르면 갈 등급 페이지 */
  href: string;
}

export interface RegistrationMonth {
  /** 1~12 */
  month: number;
  rows: RegistrationRow[];
}

/** 원서접수 시작일이 그해에 있는 접수를 월별로 (예: "1월 자격증 원서접수" 검색용) */
export function registrationsByMonth(groups: RoundGroup[], year: number): RegistrationMonth[] {
  const rows = groups
    .flatMap((group) =>
      stagesOf(group.round).flatMap((stage) =>
        stage.registrations.map((r) => ({
          key: `${group.key}-${r.uidKey}`,
          groupLabel: group.label,
          title: `${roundNameOf(group.round.round)} ${r.label}`,
          stageLabel: r.isExtra ? `${stage.label} 추가` : stage.label,
          period: r.period,
          href: seasonPagePath(year, group.grades[0]),
        })),
      ),
    )
    .filter((row) => row.period.start.startsWith(`${year}-`))
    .sort((a, b) => a.period.start.localeCompare(b.period.start) || a.groupLabel.localeCompare(b.groupLabel, "ko"));

  const months = new Map<number, RegistrationRow[]>();
  for (const row of rows) {
    const month = Number(row.period.start.slice(5, 7));
    months.set(month, [...(months.get(month) ?? []), row]);
  }
  return [...months.entries()].map(([month, monthRows]) => ({ month, rows: monthRows }));
}

/** 그달의 시험·합격발표 한 줄 (월별 페이지: "12월 자격증 시험", "합격자 발표 일정" 검색용) */
export interface MonthEventRow {
  key: string;
  groupLabel: string;
  /** 예: "제3회 실기시험", "제3회 최종 합격발표" */
  title: string;
  /** 시험은 기간, 발표는 하루 */
  period: Period;
  href: string;
}

/** 같은 이름의 묶음이 여럿이면(급수별 등) 같은 내용의 줄이 겹치므로 하나만 남긴다 */
function uniqueRows(rows: MonthEventRow[]): MonthEventRow[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const identity = `${row.groupLabel}|${row.title}|${row.period.start}|${row.period.end}`;
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

const byStart = (a: MonthEventRow, b: MonthEventRow) => a.period.start.localeCompare(b.period.start) || a.groupLabel.localeCompare(b.groupLabel, "ko");

/** 시험 시작일·합격발표일이 그달에 있는 정기 시험 회차 */
export function examEventsInMonth(groups: RoundGroup[], year: number, month: number): { exams: MonthEventRow[]; passes: MonthEventRow[] } {
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  const rowsOf = (pick: (stage: ReturnType<typeof stagesOf>[number]) => { title: string; period: Period; key: string } | null) =>
    groups
      .flatMap((group) =>
        stagesOf(group.round).flatMap((stage) => {
          const picked = pick(stage);
          if (!picked || !picked.period.start.startsWith(prefix)) return [];
          return [{ key: `${group.key}-${picked.key}`, groupLabel: group.label, title: `${roundNameOf(group.round.round)} ${picked.title}`, period: picked.period, href: seasonPagePath(year, group.grades[0]) }];
        }),
      )
      .sort(byStart);
  const rowsOfUnique = (pick: Parameters<typeof rowsOf>[0]) => uniqueRows(rowsOf(pick));
  return {
    exams: rowsOfUnique((stage) => (stage.exam ? { title: stage.examLabel, period: stage.exam, key: stage.examUidKey } : null)),
    passes: rowsOfUnique((stage) => (stage.pass ? { title: stage.passLabel, period: { start: stage.pass, end: stage.pass }, key: stage.passUidKey } : null)),
  };
}

export type RegistrationState = { kind: "open"; daysLeft: number } | { kind: "upcoming"; daysUntil: number } | { kind: "closed" };

/** 오늘 기준 접수 상태. 시작·마감 당일은 접수 중 */
export function registrationStateOn(period: Period, today: IsoDate): RegistrationState {
  if (today < period.start) return { kind: "upcoming", daysUntil: daysBetween(today, period.start) };
  if (today > period.end) return { kind: "closed" };
  return { kind: "open", daysLeft: daysBetween(today, period.end) };
}

/**
 * 처음 펼쳐 둘 달: 그해라면 이번 달(접수가 없으면 다음 접수가 있는 달, 다 지났으면 마지막 달),
 * 그해가 아니면 첫 달.
 */
export function defaultMonthOn(months: RegistrationMonth[], year: number, today: IsoDate): number | null {
  if (months.length === 0) return null;
  if (Number(today.slice(0, 4)) !== year) return months[0].month;
  const thisMonth = Number(today.slice(5, 7));
  return (months.find((m) => m.month >= thisMonth) ?? months[months.length - 1]).month;
}

export interface RegistrationHighlight {
  /** 지금 접수 중 (마감 빠른 순) */
  open: RegistrationRow[];
  /** 접수 중이 없을 때 가장 가까운 다음 접수 */
  next: RegistrationRow | null;
}

/** 맨 위 "지금 할 일": 접수 중인 것, 없으면 다음 접수 */
export function registrationHighlightOn(months: RegistrationMonth[], today: IsoDate): RegistrationHighlight {
  const rows = months.flatMap((m) => m.rows);
  const open = rows.filter((row) => registrationStateOn(row.period, today).kind === "open").sort((a, b) => a.period.end.localeCompare(b.period.end));
  const next = open.length > 0 ? null : (rows.find((row) => row.period.start > today) ?? null);
  return { open, next };
}

/** 달력 막대 하나: 이름·기간이 같은 접수(예: 공인중개사 1차·2차 동시 접수)는 한 막대로 */
export interface RegistrationBar {
  /** 목록 줄과 막대를 잇는 키 (이름 + 기간) */
  key: string;
  /** 예: "기사·산업기사 필기", "공인중개사 1차·2차" */
  label: string;
  period: Period;
  href: string;
}

export function registrationBarKeyOf(row: RegistrationRow): string {
  return `${row.groupLabel}|${row.period.start}|${row.period.end}`;
}

export function registrationBarsOf(rows: RegistrationRow[]): RegistrationBar[] {
  const bars = new Map<string, { row: RegistrationRow; stageLabels: string[] }>();
  for (const row of rows) {
    const key = registrationBarKeyOf(row);
    const bar = bars.get(key) ?? { row, stageLabels: [] };
    if (!bar.stageLabels.includes(row.stageLabel)) bar.stageLabels.push(row.stageLabel);
    bars.set(key, bar);
  }
  return [...bars.entries()].map(([key, { row, stageLabels }]) => ({
    key,
    label: `${row.groupLabel} ${stageLabels.join("·")}`,
    period: row.period,
    href: row.href,
  }));
}

/** 월별 페이지의 이전·다음 달 (접수가 있는 달만, 없으면 null) */
export function adjacentMonths(pageMonths: number[], month: number): { previous: number | null; next: number | null } {
  return {
    previous: pageMonths.filter((m) => m < month).at(-1) ?? null,
    next: pageMonths.find((m) => m > month) ?? null,
  };
}

const MONTHS_IN_YEAR = 12;

/** 월별 페이지를 만드는 달: 정기 시험의 원서접수·시험·합격발표 중 하나라도 있는 달 (빈 달 페이지는 검색에 도움이 안 됨) */
export function monthPagesOf(groups: RoundGroup[], year: number): number[] {
  const registrationMonths = new Set(registrationsByMonth(groups, year).map((m) => m.month));
  return Array.from({ length: MONTHS_IN_YEAR }, (_, i) => i + 1).filter((month) => {
    if (registrationMonths.has(month)) return true;
    const { exams, passes } = examEventsInMonth(groups, year, month);
    return exams.length > 0 || passes.length > 0;
  });
}

/** 월별 원서접수 페이지. 예: /schedule/2027/month/1 ("1월 자격증 원서접수" 검색용) */
export function monthPagePath(year: number, month: number): string {
  return `/schedule/${year}/month/${month}`;
}

export function seasonPagePath(year: number, grade?: Grade): string {
  return grade ? `/schedule/${year}/${encodeURIComponent(grade)}` : `/schedule/${year}`;
}

/** 페이지 제목용 등급 이름: 국가전문자격은 "전문자격"만으로는 검색어와 달라 풀어 쓴다 */
export function gradeTitleOf(grade: Grade): string {
  return grade === "전문자격" ? "국가전문자격" : grade;
}

/** 그 등급 일정이 공고됐는지 (정기 회차나 상시 시험 종목이 하나라도 있으면) */
export function isAnnounced(season: GradeSeason): boolean {
  return season.groups.length > 0 || season.continuous.length > 0;
}
