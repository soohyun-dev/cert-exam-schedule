import type { ExamRound, IsoDate, Period } from "../data/types";
import { stagesOf, type RoundStage } from "./stages";

export type StepState = "done" | "current" | "next" | "upcoming";

export interface RoundStep {
  label: string;
  period: Period;
  state: StepState;
}

/** 한 단계의 접수 기간: 정기~추가 접수를 한 칸으로 */
function registrationSpan(stage: RoundStage): Period | null {
  const periods = stage.registrations.map((r) => r.period);
  if (periods.length === 0) return null;
  return {
    start: periods.map((p) => p.start).sort()[0],
    end: periods
      .map((p) => p.end)
      .sort()
      .at(-1)!,
  };
}

/**
 * 회차 진행 단계와 오늘 기준 상태. 시작·종료일은 포함.
 * 진행 중인 단계가 없으면 가장 가까운 다음 단계를 'next'로 표시한다.
 */
export function roundSteps(round: ExamRound, today: IsoDate): RoundStep[] {
  const candidates: [string, Period | null][] = stagesOf(round).flatMap((stage): [string, Period | null][] => [
    [`${stage.label} 접수`, registrationSpan(stage)],
    [stage.examLabel, stage.exam],
    [stage.passLabel.replace(" 합격발표", " 발표"), stage.pass ? { start: stage.pass, end: stage.pass } : null],
  ]);
  const steps = candidates
    .filter((c): c is [string, Period] => c[1] !== null)
    .map(([label, period]): RoundStep => {
      if (period.end < today) return { label, period, state: "done" };
      if (period.start <= today) return { label, period, state: "current" };
      return { label, period, state: "upcoming" };
    });

  const hasCurrent = steps.some((s) => s.state === "current");
  const nextIndex = steps.findIndex((s) => s.state === "upcoming");
  if (!hasCurrent && nextIndex !== -1) steps[nextIndex] = { ...steps[nextIndex], state: "next" };
  return steps;
}
