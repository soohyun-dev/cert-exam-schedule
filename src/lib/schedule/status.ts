import type { ExamRound, IsoDate, Period } from "../data/types";
import { daysBetween } from "./date";

export type Badge = "접수 예정" | "접수 중" | "마감" | "시험 완료";
export type Stage = "필기" | "실기";

export interface RoundStatus {
  badge: Badge;
  /** 배지가 가리키는 단계. 시험 완료면 null */
  stage: Stage | null;
  /** 추가(빈자리) 접수 기간 중이면 true */
  extra?: boolean;
}

interface Registration {
  period: Period;
  extra: boolean;
}

/** 필기 또는 실기 한 단계: 원서접수 기간들과 시험 기간 */
interface StagePlan {
  stage: Stage;
  registrations: Registration[];
  exam: Period | null;
}

const COMPLETED: RoundStatus = { badge: "시험 완료", stage: null };

/**
 * 회차의 현재 상태. 날짜는 모두 서울 기준이며 기간의 시작일·마감일을 포함한다.
 * (마감일 당일까지 "접수 중", 다음 날 0시부터 "마감")
 */
export function getRoundStatus(round: ExamRound, today: IsoDate): RoundStatus {
  const stages = toStagePlans(round);
  return findOpenRegistration(stages, today) ?? findCurrentStage(stages, today) ?? COMPLETED;
}

function toStagePlans(round: ExamRound): StagePlan[] {
  const written: StagePlan = {
    stage: "필기",
    registrations: [
      ...(round.writtenReg ? [{ period: round.writtenReg, extra: false }] : []),
      ...(round.writtenRegExtra ? [{ period: round.writtenRegExtra, extra: true }] : []),
    ],
    exam: round.writtenExam,
  };
  const practical: StagePlan = {
    stage: "실기",
    registrations: round.practicalReg ? [{ period: round.practicalReg, extra: false }] : [],
    exam: round.practicalExam,
  };
  return [written, practical].filter((s) => s.registrations.length > 0 || s.exam !== null);
}

function findOpenRegistration(stages: StagePlan[], today: IsoDate): RoundStatus | null {
  for (const { stage, registrations } of stages) {
    const open = registrations.find((r) => isWithin(r.period, today));
    if (open) return open.extra ? { badge: "접수 중", stage, extra: true } : { badge: "접수 중", stage };
  }
  return null;
}

/** 아직 끝나지 않은 첫 단계를 찾아 접수 예정/마감을 정한다. */
function findCurrentStage(stages: StagePlan[], today: IsoDate): RoundStatus | null {
  for (const plan of stages) {
    const stageEnd = plan.exam?.end ?? latestEnd(plan.registrations);
    const isOver = !stageEnd || today > stageEnd;
    if (isOver) continue;

    const firstStart = earliestStart(plan.registrations);
    const beforeRegistration = firstStart !== null && today < firstStart;
    return { badge: beforeRegistration ? "접수 예정" : "마감", stage: plan.stage };
  }
  return null;
}

const isWithin = (period: Period, today: IsoDate) => period.start <= today && today <= period.end;

function earliestStart(registrations: Registration[]): IsoDate | null {
  return registrations.map((r) => r.period.start).sort()[0] ?? null;
}

function latestEnd(registrations: Registration[]): IsoDate | null {
  return registrations.map((r) => r.period.end).sort().at(-1) ?? null;
}

export interface ScheduleEvent {
  date: IsoDate;
  label: string;
  round: ExamRound;
}

/** 회차의 주요 날짜를 시간순으로 */
export function roundEvents(round: ExamRound): ScheduleEvent[] {
  const candidates: [IsoDate | null | undefined, string][] = [
    [round.writtenReg?.start, "필기 원서접수 시작"],
    [round.writtenReg?.end, "필기 원서접수 마감"],
    [round.writtenRegExtra?.start, "필기 추가접수 시작"],
    [round.writtenRegExtra?.end, "필기 추가접수 마감"],
    [round.writtenExam?.start, "필기시험 시작"],
    [round.writtenPass, "필기 합격발표"],
    [round.practicalReg?.start, "실기 원서접수 시작"],
    [round.practicalReg?.end, "실기 원서접수 마감"],
    [round.practicalExam?.start, "실기시험 시작"],
    [round.finalPass, "최종 합격발표"],
  ];
  return candidates
    .filter((c): c is [IsoDate, string] => Boolean(c[0]))
    .map(([date, label]) => ({ date, label, round }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface UpcomingEvent extends ScheduleEvent {
  /** 오늘부터 남은 일수 (당일 0) */
  days: number;
}

/** 오늘 포함, 가장 가까운 다음 일정 */
export function getNextEvent(rounds: ExamRound[], today: IsoDate): UpcomingEvent | null {
  const next = rounds
    .flatMap(roundEvents)
    .filter((event) => event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  return next ? { ...next, days: daysBetween(today, next.date) } : null;
}

/** 배지 문구. 예: "필기 접수 중", "필기 추가접수 중", "시험 완료" */
export function statusLabel(status: RoundStatus): string {
  if (!status.stage) return status.badge;
  if (status.extra) return `${status.stage} 추가접수 중`;
  return `${status.stage} ${status.badge}`;
}
