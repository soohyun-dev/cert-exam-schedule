import { readFileSync } from "node:fs";
import type { ExamRound } from "../src/lib/data/types";
import { monthRangeOf, toSeoulDate } from "../src/lib/schedule/date";
import { lastDateOf } from "../src/lib/schedule/round";

/*
 * 홈은 빌드한 달 1일 전에 끝난 회차를 보내지 않는다(groupsStillShown). 그래서 홈 E2E는 날짜를 하드코딩하지 않고,
 * 빌드에 쓴 스냅샷에서 아직 홈에 남는 정보처리기사(기사·산업기사 묶음) 회차를 골라 그 날짜로 시계를 맞춘다.
 */
const INFORMATION_ENGINEER = "1320";

interface Snapshot {
  schedules: Record<string, Record<string, { rounds: ExamRound[] }>>;
}

export function engineerRoundsOnHome(): ExamRound[] {
  const snapshot: Snapshot = JSON.parse(readFileSync("data/snapshot.json", "utf8"));
  const monthStart = monthRangeOf(toSeoulDate(new Date())).start;
  return Object.values(snapshot.schedules[INFORMATION_ENGINEER] ?? {})
    .flatMap((entry) => entry.rounds)
    .filter((round) => round.round > 0 && (lastDateOf(round) ?? "") >= monthStart);
}
