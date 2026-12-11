import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { stagesOf } from "../schedule/stages";
import { parsePace, studyEstimates } from "./study";

const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const first = rounds.find((round) => round.year === 2026 && round.round === 1)!;
const writtenExam = stagesOf(first)[0].exam!.start; // 전기기사 2026 제1회 필기 01.30

describe("시험 준비 기간 계산기", () => {
  it("시험 전날까지의 날을 일주일 공부 일수로 줄이고 하루 시간을 곱한다", () => {
    // 01.02 → 01.30: 28일, 주 5일이면 20일, 하루 2시간이면 40시간
    const [written] = studyEstimates(first, "2026-01-02", { hoursPerDay: 2, daysPerWeek: 5 });
    expect(writtenExam).toBe("2026-01-30");
    expect(written).toMatchObject({ label: "필기시험", studyDays: 20, totalHours: 40 });
  });

  it("시험 당일부터는 그 시험을 빼고 다음 시험만", () => {
    const labels = studyEstimates(first, writtenExam, { hoursPerDay: 1, daysPerWeek: 7 }).map((estimate) => estimate.label);
    expect(labels).not.toContain("필기시험");
    expect(labels.length).toBeGreaterThan(0);
  });

  it("저장값이 고를 수 있는 값이 아니면 기본값", () => {
    expect(parsePace(JSON.stringify({ hoursPerDay: 99, daysPerWeek: 6 }))).toEqual({ hoursPerDay: 2, daysPerWeek: 6 });
    expect(parsePace("{oops")).toEqual({ hoursPerDay: 2, daysPerWeek: 5 });
  });
});
