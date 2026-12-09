import { describe, expect, it } from "vitest";
import { buildTrend, formatTick, niceTicks } from "./trend";

const counts = (year: number, examinees: number, passed: number) => ({ year, received: examinees, examinees, passed });

describe("buildTrend", () => {
  it("필기가 있으면 필기 응시자, 합격률은 필기·최종 따로", () => {
    const trend = buildTrend([
      { year: 2024, written: counts(2024, 1000, 300), practical: counts(2024, 500, 250) },
      { year: 2025, written: counts(2025, 2000, 500), practical: null },
    ]);
    expect(trend.basis).toBe("필기");
    expect(trend.points).toEqual([
      { year: 2024, examinees: 1000, writtenRate: 0.3, practicalRate: 0.5 },
      { year: 2025, examinees: 2000, writtenRate: 0.25, practicalRate: null },
    ]);
  });

  it("필기가 없는 종목은 실기 응시자, 시행하지 않은 해는 null", () => {
    const trend = buildTrend([
      { year: 2024, written: counts(2024, 0, 0), practical: counts(2024, 0, 0) },
      { year: 2025, written: null, practical: counts(2025, 800, 400) },
    ]);
    expect(trend.basis).toBe("실기");
    expect(trend.points.map((p) => p.examinees)).toEqual([null, 800]);
  });
});

describe("niceTicks", () => {
  it("최댓값을 덮는 깔끔한 눈금", () => {
    expect(niceTicks(64_080)).toEqual([0, 20_000, 40_000, 60_000, 80_000]);
    expect(niceTicks(1)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(niceTicks(0)).toEqual([0]);
  });
});

describe("formatTick", () => {
  it("1만 미만은 그대로, 이상은 축약", () => {
    expect(formatTick(5000)).toBe("5,000");
    expect(formatTick(20_000)).toBe("2만");
  });
});
