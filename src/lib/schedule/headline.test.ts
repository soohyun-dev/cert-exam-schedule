import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { headlineOf } from "./headline";

const electric = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("headlineOf", () => {
  it("가장 가까운 다음 일정과 D-day", () => {
    // 기사 1회 필기 접수 01.12 시작
    expect(headlineOf(electric, "2026-01-09")).toEqual({ label: "필기 원서접수 시작", dday: "D-3", roundTitle: "2026년 제1회" });
  });

  it("당일은 D-DAY", () => {
    expect(headlineOf(electric, "2026-01-12")?.dday).toBe("D-DAY");
  });

  it("남은 일정이 없으면 없음", () => {
    expect(headlineOf(electric, "2027-01-01")).toBeNull();
  });
});
