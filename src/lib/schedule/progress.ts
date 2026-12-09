import type { ExamRound, IsoDate, Period } from "../data/types";

export type StepState = "done" | "current" | "next" | "upcoming";

export interface RoundStep {
  label: string;
  period: Period;
  state: StepState;
}

const day = (date: IsoDate | null): Period | null => (date ? { start: date, end: date } : null);

/** 필기 접수는 정기~추가 접수를 한 단계로 본다 */
function writtenRegistration(round: ExamRound): Period | null {
  if (!round.writtenReg) return round.writtenRegExtra;
  const extraEnd = round.writtenRegExtra?.end;
  return extraEnd && extraEnd > round.writtenReg.end ? { start: round.writtenReg.start, end: extraEnd } : round.writtenReg;
}

/**
 * 회차 진행 단계와 오늘 기준 상태. 시작·종료일은 포함.
 * 진행 중인 단계가 없으면 가장 가까운 다음 단계를 'next'로 표시한다.
 */
export function roundSteps(round: ExamRound, today: IsoDate): RoundStep[] {
  const candidates: [string, Period | null][] = [
    ["필기 접수", writtenRegistration(round)],
    ["필기시험", round.writtenExam],
    ["필기 발표", day(round.writtenPass)],
    ["실기 접수", round.practicalReg],
    ["실기시험", round.practicalExam],
    ["최종 발표", day(round.finalPass)],
  ];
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
