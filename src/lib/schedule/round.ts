import type { ExamRound, IsoDate } from "../data/types";
import { stagesOf } from "./stages";

/** 회차의 마지막 일정 날짜 (날짜가 하나도 없으면 null) */
export function lastDateOf(round: ExamRound): IsoDate | null {
  const dates = stagesOf(round)
    .flatMap((stage) => [...stage.registrations.map((r) => r.period.end), stage.exam?.end, stage.pass])
    .filter((d): d is IsoDate => Boolean(d));
  return dates.sort().at(-1) ?? null;
}
