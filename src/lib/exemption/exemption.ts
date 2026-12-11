import type { ExamRound, IsoDate, Period } from "../data/types";
import { daysBetween } from "../schedule/date";
import { roughPeriod } from "../schedule/estimate";
import { stagesOf } from "../schedule/stages";

/*
 * 필기 면제 기간 계산 (국가기술자격).
 * 근거: 큐넷 국가기술자격 검정 시행계획 공고(2024) "필기시험의 면제 기간은 관련 법령에 따라 필기시험 합격자 발표일로부터
 * 2년간 면제되고 있으며, 실기시험 원서접수 시점에 면제 기간이 만료된 경우 실기시험 원서접수 불가".
 * 마지막 날의 정확한 경계(발표일 2년 뒤 당일 포함 여부)는 공고에 없어, 화면에서 "2년 뒤 같은 날 무렵"으로 말하고
 * 그 날짜에 걸친 접수는 큐넷 확인을 권한다(추측하지 않음).
 */
export const EXEMPTION_YEARS = 2;

/** 발표일 2년 뒤 같은 날 (2월 29일이면 2월 28일) */
export function exemptionEndOf(passDate: IsoDate): IsoDate {
  const year = Number(passDate.slice(0, 4)) + EXEMPTION_YEARS;
  const monthDay = passDate.slice(5) === "02-29" ? "02-28" : passDate.slice(5);
  return `${year}-${monthDay}`;
}

/** ok: 면제 중에 접수 기간이 끝남 / edge: 접수 기간 중에 면제가 끝남(일찍 접수해야 함) */
export type ChanceFit = "ok" | "edge";

export interface PracticalChance {
  key: string;
  year: number;
  round: number;
  stageLabel: string;
  registration: Period;
  exam: Period | null;
  fit: ChanceFit;
}

export interface EstimatedChance {
  key: string;
  year: number;
  round: number;
  stageLabel: string;
  /** 예: "3월 말~4월 중순" (직전 해 기준 참고·예상) */
  registrationWhen: string;
  examWhen: string | null;
}

export interface ExemptionResult {
  end: IsoDate;
  /** 오늘부터 면제가 끝나는 날까지 (지났으면 음수) */
  daysLeft: number;
  /** 발표일부터 면제 끝까지 중 지난 비율 (0~1) */
  elapsed: number;
  chances: PracticalChance[];
  /** 아직 공고 전인 해의 예상 회차 (직전 해 같은 회차 기준) */
  estimated: EstimatedChance[];
}

interface SecondStage {
  round: ExamRound;
  stageLabel: string;
  registration: Period;
  exam: Period | null;
}

function secondStageOf(round: ExamRound): SecondStage | null {
  const second = stagesOf(round)[1];
  const registration = second?.registrations.find((entry) => !entry.isExtra)?.period;
  if (!second || !registration) return null;
  return { round, stageLabel: second.label, registration, exam: second.exam };
}

const shiftYear = (date: IsoDate, years: number): IsoDate => `${Number(date.slice(0, 4)) + years}${date.slice(4)}`;

/** 필기 합격발표가 이미 난 회차 (계산기에서 고를 수 있는 회차), 최근 순 */
export function passedWrittenRounds(rounds: ExamRound[], today: IsoDate): { round: ExamRound; passDate: IsoDate }[] {
  return rounds
    .flatMap((round) => {
      const passDate = stagesOf(round)[0]?.pass;
      return passDate && passDate <= today && secondStageOf(round) ? [{ round, passDate }] : [];
    })
    .sort((a, b) => b.passDate.localeCompare(a.passDate));
}

export function exemptionOf(rounds: ExamRound[], passDate: IsoDate, today: IsoDate): ExemptionResult {
  const end = exemptionEndOf(passDate);
  const seconds = rounds.flatMap((round) => secondStageOf(round) ?? []);
  const chances = seconds
    .filter(({ registration }) => registration.start > passDate && registration.start < end && registration.end >= today)
    .sort((a, b) => a.registration.start.localeCompare(b.registration.start))
    .map(({ round, stageLabel, registration, exam }) => ({
      key: `${round.year}-${round.round}`,
      year: round.year,
      round: round.round,
      stageLabel,
      registration,
      exam,
      fit: (registration.end < end ? "ok" : "edge") as ChanceFit,
    }));

  return {
    end,
    daysLeft: daysBetween(today, end),
    elapsed: Math.min(1, Math.max(0, daysBetween(passDate, today) / daysBetween(passDate, end))),
    chances,
    estimated: estimatedChances(seconds, end, today),
  };
}

/** 데이터의 마지막 해 다음 해들 중 면제 기간 안에 드는 회차를 직전 해 같은 회차로 예상 */
function estimatedChances(seconds: SecondStage[], end: IsoDate, today: IsoDate): EstimatedChance[] {
  if (seconds.length === 0) return [];
  const latestYear = Math.max(...seconds.map(({ round }) => round.year));
  const latest = seconds.filter(({ round }) => round.year === latestYear);
  const lastYear = Number(end.slice(0, 4));
  const estimated: EstimatedChance[] = [];
  for (let offset = 1; latestYear + offset <= lastYear; offset += 1) {
    for (const { round, stageLabel, registration, exam } of latest) {
      const start = shiftYear(registration.start, offset);
      if (start >= end || shiftYear(registration.end, offset) < today) continue;
      estimated.push({
        key: `${latestYear + offset}-${round.round}`,
        year: latestYear + offset,
        round: round.round,
        stageLabel,
        registrationWhen: roughPeriod(registration),
        examWhen: exam ? roughPeriod(exam) : null,
      });
    }
  }
  return estimated;
}
