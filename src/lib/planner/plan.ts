import type { ExamRound, IsoDate } from "../data/types";
import { daysBetween } from "../schedule/date";
import { lastDateOf } from "../schedule/round";
import { estimateRounds, type EstimatedLine } from "../schedule/estimate";
import { stagesOf } from "../schedule/stages";

/*
 * 나의 시험 플래너: 종목마다 목표 회차 하나와 체크리스트. 브라우저(localStorage)에만 저장한다.
 * 회차는 "연도-회차"(예: "2026-1")로 가리켜 데이터가 갱신돼도 같은 회차를 찾는다.
 */
export const CHECKLIST = [
  { id: "registered", label: "원서접수 완료" },
  { id: "ticket", label: "수험표 출력" },
  { id: "done", label: "시험 완료" },
] as const;

export type CheckId = (typeof CHECKLIST)[number]["id"];

export interface Plan {
  /** 목표 회차. 예: "2026-1" */
  roundKey: string;
  checks: CheckId[];
}

export type Plans = Record<string, Plan>;

const CHECK_IDS = new Set<string>(CHECKLIST.map((item) => item.id));
/** 너무 많은 종목을 쌓아 두지 않게 (즐겨찾기 상한과 같은 크기) */
export const MAX_PLANS = 20;
/** 남은 일정은 가까운 것 몇 개만 보여 준다 */
const UPCOMING_LIMIT = 3;
const DAYS_PER_WEEK = 7;

export const roundKeyOf = ({ year, round }: Pick<ExamRound, "year" | "round">): string => `${year}-${round}`;

function isPlan(value: unknown): value is Plan {
  if (typeof value !== "object" || value === null) return false;
  const { roundKey, checks } = value as Record<string, unknown>;
  return typeof roundKey === "string" && Array.isArray(checks) && checks.every((check) => typeof check === "string" && CHECK_IDS.has(check));
}

/** 저장된 문자열을 읽는다. 손상되었으면 그 항목만(또는 전부) 버린다 */
export function parsePlans(raw: string | null): Plans {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    const entries = Object.entries(parsed).filter((entry): entry is [string, Plan] => isPlan(entry[1]));
    return Object.fromEntries(entries.slice(0, MAX_PLANS).map(([slug, { roundKey, checks }]) => [slug, { roundKey, checks }]));
  } catch {
    return {};
  }
}

/** 목표 회차를 정한다. 회차가 바뀌면 체크리스트는 새로 시작 */
export function setTargetRound(plans: Plans, slug: string, roundKey: string): Plans {
  if (plans[slug]?.roundKey === roundKey) return plans;
  const others = Object.entries(removePlan(plans, slug)).slice(0, MAX_PLANS - 1);
  return { [slug]: { roundKey, checks: [] }, ...Object.fromEntries(others) };
}

export function removePlan(plans: Plans, slug: string): Plans {
  return Object.fromEntries(Object.entries(plans).filter(([saved]) => saved !== slug));
}

export function toggleCheck(plans: Plans, slug: string, check: CheckId): Plans {
  const plan = plans[slug];
  if (!plan) return plans;
  const checks = plan.checks.includes(check) ? plan.checks.filter((c) => c !== check) : [...plan.checks, check];
  return { ...plans, [slug]: { ...plan, checks } };
}

export interface Milestone {
  label: string;
  date: IsoDate;
  days: number;
}

/** 목표로 고를 수 있는 회차: 아직 끝나지 않은 회차 */
export function selectableRounds(rounds: ExamRound[], today: IsoDate): ExamRound[] {
  return rounds.filter((round) => {
    const last = lastDateOf(round);
    return last !== null && last >= today;
  });
}

/** 회차의 마지막 시험일. 시험이 하나도 없으면 null */
function lastExamDateOf(round: ExamRound): IsoDate | null {
  return stagesOf(round).flatMap((stage) => (stage.exam ? [stage.exam.end] : [])).sort().at(-1) ?? null;
}

/**
 * 플래너 목표로 고를 수 있는 회차: 아직 시험이 남은 회차.
 * 시험이 다 끝나고 합격발표만 남은 회차는 준비 목표가 될 수 없어 뺀다.
 */
export function targetRounds(rounds: ExamRound[], today: IsoDate): ExamRound[] {
  return rounds.filter((round) => {
    const lastExam = lastExamDateOf(round);
    return lastExam !== null && lastExam >= today;
  });
}

/** 공고 전 회차를 목표로 고를 때 쓰는 예상 회차 ("2027-1"처럼 실제 회차와 같은 키라 공고되면 그대로 이어진다) */
export interface EstimatedTarget {
  key: string;
  year: number;
  round: number;
  lines: EstimatedLine[];
}

/**
 * 고를 수 있는 회차가 없을 때(올해 시험이 끝났고 내년은 공고 전) 직전 해 같은 회차로 만든 내년 예상 회차.
 * 화면에는 반드시 '예상' 표시와 함께 쓴다(공고 전 예상 시기 규칙과 같음).
 */
export function estimatedTargets(rounds: ExamRound[], today: IsoDate): EstimatedTarget[] {
  if (rounds.length === 0 || targetRounds(rounds, today).length > 0) return [];
  const latestYear = Math.max(...rounds.map((round) => round.year));
  const nextYear = latestYear + 1;
  return estimateRounds(rounds.filter((round) => round.year === latestYear)).map(({ round, lines }) => ({
    key: roundKeyOf({ year: nextYear, round }),
    year: nextYear,
    round,
    lines,
  }));
}

/** 회차의 할 일 날짜: 단계마다 정기 접수 마감 → 시험 시작 → 합격발표 */
function milestonesOf(round: ExamRound, today: IsoDate): Milestone[] {
  return stagesOf(round)
    .flatMap((stage) => {
      const regular = stage.registrations.find((registration) => !registration.isExtra);
      return [
        regular && { label: `${stage.label} 접수 마감`, date: regular.period.end },
        stage.exam && { label: stage.examLabel, date: stage.exam.start },
        stage.pass && { label: stage.passLabel, date: stage.pass },
      ];
    })
    .filter((item): item is { label: string; date: IsoDate } => Boolean(item))
    .map((item) => ({ ...item, days: daysBetween(today, item.date) }));
}

/** 오늘 이후 가까운 할 일 몇 개 */
export function upcomingMilestones(round: ExamRound, today: IsoDate): Milestone[] {
  return milestonesOf(round, today)
    .filter((milestone) => milestone.days >= 0)
    .sort((a, b) => a.days - b.days)
    .slice(0, UPCOMING_LIMIT);
}

/** "약 N주" (7일 미만이면 null: D-day로 충분) */
export function weeksLeftText(days: number): string | null {
  return days >= DAYS_PER_WEEK ? `약 ${Math.floor(days / DAYS_PER_WEEK)}주` : null;
}
