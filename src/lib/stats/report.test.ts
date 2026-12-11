import { describe, expect, it } from "vitest";
import type { Qualification } from "../data/types";
import { buildStatsReport, MIN_PREVIOUS_FOR_CHANGE } from "./report";
import type { StatsEntry, StatsSnapshot, YearCounts } from "./types";

const counts = (year: number, received: number, examinees: number, passed = 0): YearCounts => ({ year, received, examinees, passed });
const qualification = (jmCd: string, name: string): Qualification => ({ jmCd, name, slug: name, grade: "기사" }) as Qualification;
const entry = (written: YearCounts[] | null, practical: YearCounts[] | null): StatsEntry => ({ baseYear: 2025, written, practical, fetchedAt: "" });
const snapshotOf = (items: Record<string, StatsEntry>): StatsSnapshot => ({ version: 1, refreshedAt: "", targetYear: 2025, displayYear: 2025, items });

describe("buildStatsReport", () => {
  const qualifications = [qualification("1", "늘어난기사"), qualification("2", "줄어든기사"), qualification("3", "작은기사"), qualification("4", "실기만")];
  const report = buildStatsReport(
    qualifications,
    snapshotOf({
      "1": entry([counts(2025, 3000, 2000), counts(2024, 2000, 1000)], [counts(2025, 900, 800, 400), counts(2024, 500, 400, 100)]),
      "2": entry([counts(2025, 1500, 900), counts(2024, 2200, 2000)], null),
      "3": entry([counts(2025, 90, 80), counts(2024, 20, 10)], null),
      "4": entry(null, [counts(2025, 1200, 1000, 300), counts(2024, 1100, 1000, 200)]),
    }),
    2025,
  );

  it("전체 합계와 전년 합계", () => {
    expect(report.totals).toEqual({
      writtenExaminees: 2980,
      practicalExaminees: 1800,
      finalPassed: 700,
      previous: { writtenExaminees: 3010, practicalExaminees: 1400, finalPassed: 300 },
    });
  });

  it(`증감 순위는 전년 응시자 ${MIN_PREVIOUS_FOR_CHANGE}명 이상만, 필기가 없으면 실기 기준`, () => {
    expect(report.growing.map((e) => [e.name, e.rate])).toEqual([["늘어난기사", 1]]);
    expect(report.shrinking.map((e) => [e.name, e.rate])).toEqual([["줄어든기사", -0.55]]);
    expect(report.growing.concat(report.shrinking).some((e) => e.name === "작은기사")).toBe(false);
  });

  it("결시율 = (접수자 − 응시자) / 접수자, 높은 순", () => {
    expect(report.noShow.map((e) => e.name)).toEqual(["줄어든기사", "늘어난기사", "실기만"]);
    expect(report.noShow[0].rate).toBeCloseTo(0.4);
    expect(report.noShow[2]).toMatchObject({ basis: "실기", count: 1200 });
  });

  it("전년 기록이 없으면 전년 합계는 null", () => {
    const first = buildStatsReport([qualification("1", "새기사")], snapshotOf({ "1": entry([counts(2025, 10, 5)], null) }), 2025);
    expect(first.totals.previous).toBeNull();
  });
});
