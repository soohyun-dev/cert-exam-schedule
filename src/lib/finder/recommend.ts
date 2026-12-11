import type { ExamRound, IsoDate, Period } from "../data/types";
import { addDays, daysBetween } from "../schedule/date";
import { stagesOf, type RoundStage } from "../schedule/stages";

/*
 * 내 시험 일정 찾기: 종목 → 볼 단계(처음부터 / 다음 단계만) → 시기 → 준비 기간을 받아,
 * 아직 접수할 수 있는 회차 중 "준비를 마친 뒤 가장 먼저 보는" 회차를 고른다.
 * 준비 기간 추천값은 근거 데이터가 없어 정하지 않는다(사용자가 고름, 사용자 결정 2026-12-11).
 */

/** 0: 처음 단계부터(필기·1차), 1: 다음 단계만(실기·2차, 앞 단계 합격자) */
export type StartStage = 0 | 1;

export type Timing = { kind: "asap" } | { kind: "month"; month: string /* "2027-03" */ };

export const PREP_MONTH_OPTIONS = [1, 2, 3, 6] as const;
export type PrepMonths = (typeof PREP_MONTH_OPTIONS)[number];

const DAYS_PER_MONTH = 30;

export interface FinderAnswers {
  startStage: StartStage;
  timing: Timing;
  prepMonths: PrepMonths;
}

export type RegistrationStatus = { kind: "open"; daysLeft: number } | { kind: "upcoming"; daysUntil: number };

export interface RoundPick {
  round: ExamRound;
  /** 내가 볼 단계 */
  stage: RoundStage;
  registration: Period;
  exam: Period;
  /** 내가 볼 단계의 다음 단계들(예: 필기부터 보면 실기·최종 발표까지) */
  laterStages: RoundStage[];
  status: RegistrationStatus;
}

export interface Recommendation {
  pick: RoundPick | null;
  /** 추천 다음으로 볼 수 있는 회차 (최대 2개) */
  alternatives: RoundPick[];
  /** 준비를 마치는 날 */
  readyOn: IsoDate;
}

const ALTERNATIVE_LIMIT = 2;

/** 그 단계로 시작할 수 있는 회차: 정기 접수가 아직 안 끝났고 시험일이 있는 회차 (시험 순) */
function candidatesOf(rounds: ExamRound[], startStage: StartStage, today: IsoDate): RoundPick[] {
  return rounds
    .flatMap((round): RoundPick[] => {
      const stages = stagesOf(round);
      const stage = stages[startStage];
      const registration = stage?.registrations.find((r) => !r.isExtra)?.period;
      if (!stage || !stage.exam || !registration || registration.end < today) return [];
      const status: RegistrationStatus =
        registration.start <= today ? { kind: "open", daysLeft: daysBetween(today, registration.end) } : { kind: "upcoming", daysUntil: daysBetween(today, registration.start) };
      return [{ round, stage, registration, exam: stage.exam, laterStages: stages.slice(startStage + 1), status }];
    })
    .sort((a, b) => a.exam.start.localeCompare(b.exam.start));
}

/** 시험 시기로 고를 수 있는 달 ("2027-03"), 가까운 순 */
export function timingMonthsOf(rounds: ExamRound[], startStage: StartStage, today: IsoDate): string[] {
  return [...new Set(candidatesOf(rounds, startStage, today).map((pick) => pick.exam.start.slice(0, 7)))];
}

/** 이 종목에 두 번째 단계(실기·2차 등)가 있는지와 단계 이름. 예: ["필기", "실기"] */
export function stageNamesOf(rounds: ExamRound[]): [first: string, second: string | null] {
  const sample = rounds.map(stagesOf).find((stages) => stages.length > 0) ?? [];
  return [sample[0]?.label ?? "시험", sample[1]?.label ?? null];
}

export function recommend(rounds: ExamRound[], today: IsoDate, { startStage, timing, prepMonths }: FinderAnswers): Recommendation {
  const readyOn = addDays(today, prepMonths * DAYS_PER_MONTH);
  const earliest = timing.kind === "month" && `${timing.month}-01` > readyOn ? `${timing.month}-01` : readyOn;
  const candidates = candidatesOf(rounds, startStage, today);
  // 필기 CBT처럼 시험 기간이 긴 회차는 기간 안에서 날짜를 고르므로, 기간이 끝나기 전에 준비를 마치면 볼 수 있다
  const index = candidates.findIndex((pick) => pick.exam.end >= earliest);
  if (index === -1) return { pick: null, alternatives: candidates.slice(-ALTERNATIVE_LIMIT), readyOn };
  return { pick: candidates[index], alternatives: candidates.slice(index + 1, index + 1 + ALTERNATIVE_LIMIT), readyOn };
}
