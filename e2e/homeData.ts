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
  qualifications: { jmCd: string; name: string; slug: string }[];
  schedules: Record<string, Record<string, { rounds: ExamRound[] }>>;
}

export function engineerRoundsOnHome(): ExamRound[] {
  const snapshot: Snapshot = JSON.parse(readFileSync("data/snapshot.json", "utf8"));
  const monthStart = monthRangeOf(toSeoulDate(new Date())).start;
  return Object.values(snapshot.schedules[INFORMATION_ENGINEER] ?? {})
    .flatMap((entry) => entry.rounds)
    .filter((round) => round.round > 0 && (lastDateOf(round) ?? "") >= monthStart);
}

/** 빌드 날 이후 가장 먼저 열리는 정기 원서접수 (접수 오픈 페이지 E2E용). 없으면 null */
export async function firstUpcomingOpening() {
  const { getRegistrationOpenings } = await import("../src/lib/data/repository");
  const now = new Date();
  const today = toSeoulDate(now);
  return getRegistrationOpenings(now.getFullYear(), today).find((opening) => opening.start > today) ?? null;
}

/**
 * 빌드 날 기준 아직 끝나지 않은 일정이 있는 종목 (종목 페이지의 '구글 캘린더에 하나씩 추가'는 그런 일정만 보여 줌).
 * 전기기사를 먼저 보고, 연말처럼 다 끝났으면 다른 종목. 없으면 null
 */
export function examWithUpcomingSchedule(preferredJmCd = "1150"): { name: string; slug: string } | null {
  const snapshot: Snapshot = JSON.parse(readFileSync("data/snapshot.json", "utf8"));
  const today = toSeoulDate(new Date());
  const hasUpcoming = (jmCd: string) =>
    Object.values(snapshot.schedules[jmCd] ?? {})
      .flatMap((entry) => entry.rounds)
      .some((round) => (lastDateOf(round) ?? "") >= today);
  const preferred = snapshot.qualifications.find((q) => q.jmCd === preferredJmCd);
  if (preferred && hasUpcoming(preferred.jmCd)) return preferred;
  return snapshot.qualifications.find((q) => hasUpcoming(q.jmCd)) ?? null;
}
