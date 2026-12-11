import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { defaultPlanYear, planRowsOf, planYearsOf } from "./yearPlan";

const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("연간 응시 계획표", () => {
  it("회차·단계마다 한 줄: 정기 접수, 시험, 발표", () => {
    const [first] = planRowsOf(rounds, 2026);
    expect(first).toMatchObject({ roundName: "제1회", stage: "필기", registration: { start: "2026-01-12", end: "2026-01-15" } });
    expect(first.exam?.start).toBe("2026-01-30");
  });

  it("처음 보여 줄 해는 아직 끝나지 않은 회차가 있는 해", () => {
    expect(planYearsOf([rounds])).toEqual([2026]);
    expect(defaultPlanYear([rounds], "2026-03-01")).toBe(2026);
    expect(defaultPlanYear([rounds], "2030-01-01")).toBe(2026);
    expect(defaultPlanYear([], "2026-03-01")).toBeNull();
  });
});
