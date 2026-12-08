import type { ExamRound, IsoDate } from "../data/types";

/** 회차의 마지막 일정 날짜 (날짜가 하나도 없으면 null) */
export function lastDateOf(round: ExamRound): IsoDate | null {
  const dates = [
    round.writtenReg?.end,
    round.writtenRegExtra?.end,
    round.writtenExam?.end,
    round.writtenPass,
    round.practicalReg?.end,
    round.practicalExam?.end,
    round.finalPass,
  ].filter((d): d is IsoDate => Boolean(d));
  return dates.sort().at(-1) ?? null;
}
