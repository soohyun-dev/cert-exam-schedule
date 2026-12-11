import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeProfessionalRounds, normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { ExamRound, IsoDate } from "../data/types";
import { addDays } from "./date";
import { getRoundStatus } from "./status";
import { compactTimeline, expandTimeline, roundStatusTimeline, statusOn } from "./statusTimeline";

const technical = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const continuous = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm7780.json")).items);
const professional = normalizeProfessionalRounds(parseScheduleJson(readFixture("schd-2026-S-jm9500.json")).items);

/** 2025-12-01 ~ 2027-01-31 매일 */
function everyDay(): IsoDate[] {
  const days: IsoDate[] = [];
  for (let day: IsoDate = "2025-12-01"; day <= "2027-01-31"; day = addDays(day, 1)) days.push(day);
  return days;
}

function expectSameAsDirect(rounds: ExamRound[]) {
  for (const round of rounds) {
    const timeline = roundStatusTimeline(round);
    for (const day of everyDay()) expect(statusOn(timeline, day), `${round.description} ${day}`).toEqual(getRoundStatus(round, day));
  }
}

describe("roundStatusTimeline", () => {
  it("모든 날짜에서 getRoundStatus와 같은 상태 (국가기술·상시·국가전문, 접수 마감 당일·다음 날 경계 포함)", () => {
    expectSameAsDirect([...technical, ...continuous, ...professional]);
  });

  it("상태가 바뀌는 날만 남겨 짧다", () => {
    const timeline = roundStatusTimeline(technical[0]);
    expect(timeline.length).toBeLessThan(12);
    expect(timeline[0].from).toBe("0000-01-01");
  });
});

describe("짧은 꼴로 보내고 되돌리기", () => {
  it("배지·단계·추가 접수 여부가 그대로", () => {
    const timeline = [
      { from: "0000-01-01", status: { badge: "접수 예정" as const, stage: "필기" } },
      { from: "2026-03-02", status: { badge: "접수 중" as const, stage: "필기", extra: true } },
      { from: "2026-04-01", status: { badge: "시험 완료" as const, stage: null } },
    ];
    expect(expandTimeline(compactTimeline(timeline))).toEqual(timeline);
  });
});
