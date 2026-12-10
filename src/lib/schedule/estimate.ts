import type { ExamRound, IsoDate, Period } from "../data/types";
import { stagesOf } from "./stages";

/*
 * 내년 일정이 공고되기 전에 보여 주는 "예상 시기". 올해(직전 해) 같은 회차의 날짜를
 * 초순·중순·말 단위로 뭉뚱그려 보여 준다. 정확한 날짜처럼 보이지 않게 일 단위는 쓰지 않고,
 * 화면에는 반드시 "참고·예상" 표시와 함께 쓴다(사용자 결정 2026-12-11).
 */

/** 상시 시험처럼 회차가 많은 종목은 앞의 몇 회만 보여 준다 */
export const MAX_ESTIMATED_ROUNDS = 6;

export interface EstimatedLine {
  /** 예: "필기 접수", "필기시험", "최종 합격발표" */
  label: string;
  /** 예: "1월 중순", "1월 말~3월 초" */
  when: string;
}

export interface EstimatedRound {
  round: number;
  lines: EstimatedLine[];
}

/** 날짜를 "1월 초", "1월 중순", "1월 말"로 */
export function partOfMonth(date: IsoDate): string {
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  const part = day <= 10 ? "초" : day <= 20 ? "중순" : "말";
  return `${month}월 ${part}`;
}

/** 기간을 대략의 시기로. 같은 시기면 하나로 */
export function roughPeriod({ start, end }: Period): string {
  const from = partOfMonth(start);
  const to = partOfMonth(end);
  return from === to ? from : `${from}~${to}`;
}

/** 직전 해 회차들로 만든 예상 시기 (회차 순서대로, 최대 MAX_ESTIMATED_ROUNDS) */
export function estimateRounds(previousRounds: ExamRound[]): EstimatedRound[] {
  return [...previousRounds]
    .sort((a, b) => a.round - b.round)
    .slice(0, MAX_ESTIMATED_ROUNDS)
    .map((round) => ({ round: round.round, lines: linesOf(round) }))
    .filter((estimate) => estimate.lines.length > 0);
}

function linesOf(round: ExamRound): EstimatedLine[] {
  const stages = stagesOf(round);
  const lines = stages.flatMap((stage) => {
    const regular = stage.registrations.find((registration) => !registration.isExtra);
    return [
      ...(regular ? [{ label: `${stage.label} 접수`, when: roughPeriod(regular.period) }] : []),
      ...(stage.exam ? [{ label: stage.examLabel, when: roughPeriod(stage.exam) }] : []),
    ];
  });
  const finalStage = stages.at(-1);
  if (finalStage?.pass) lines.push({ label: finalStage.passLabel, when: partOfMonth(finalStage.pass) });
  return lines;
}
