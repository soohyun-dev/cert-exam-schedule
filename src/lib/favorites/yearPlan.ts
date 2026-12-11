import type { ExamRound, IsoDate, Period } from "../data/types";
import { lastDateOf } from "../schedule/round";
import { roundNameOf } from "../schedule/roundName";
import { stagesOf } from "../schedule/stages";

/*
 * 연간 응시 계획표(인쇄·PDF): 내 종목마다 한 해의 회차·단계별 정기 접수, 시험, 발표를 한 줄씩.
 * 추가(빈자리) 접수는 줄이 길어지므로 접수 칸에 "추가 있음"으로만 알린다.
 */
export interface PlanRow {
  roundName: string;
  stage: string;
  registration: Period | null;
  hasExtraRegistration: boolean;
  exam: Period | null;
  pass: IsoDate | null;
}

export interface PlanSection {
  name: string;
  rows: PlanRow[];
}

export function planRowsOf(rounds: ExamRound[], year: number): PlanRow[] {
  return rounds
    .filter((round) => round.year === year)
    .flatMap((round) =>
      stagesOf(round).map((stage) => ({
        roundName: roundNameOf(round.round),
        stage: stage.label,
        registration: stage.registrations.find((registration) => !registration.isExtra)?.period ?? null,
        hasExtraRegistration: stage.registrations.some((registration) => registration.isExtra),
        exam: stage.exam,
        pass: stage.pass,
      })),
    );
}

/** 계획표에 고를 해들 (오래된 순) */
export function planYearsOf(roundLists: ExamRound[][]): number[] {
  return [...new Set(roundLists.flat().map((round) => round.year))].sort((a, b) => a - b);
}

/** 처음 보여 줄 해: 아직 끝나지 않은 회차가 있는 가장 이른 해, 없으면 가장 늦은 해 */
export function defaultPlanYear(roundLists: ExamRound[][], today: IsoDate): number | null {
  const rounds = roundLists.flat();
  const ongoingYears = rounds.filter((round) => (lastDateOf(round) ?? "") >= today).map((round) => round.year);
  if (ongoingYears.length > 0) return Math.min(...ongoingYears);
  const years = planYearsOf(roundLists);
  return years.at(-1) ?? null;
}
