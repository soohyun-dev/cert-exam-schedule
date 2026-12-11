import { describe, expect, it } from "vitest";
import type { RankingEntry } from "../stats/ranking";
import { fieldStatsSummary } from "./summary";

const entry = (name: string, examinees: number, previousExaminees: number | null, practicalPassRate: number | null): RankingEntry => ({
  jmCd: name,
  name,
  slug: name,
  grade: "기사",
  examinees,
  basis: "필기",
  previousExaminees,
  writtenPassRate: null,
  practicalPassRate,
});

describe("fieldStatsSummary", () => {
  it("전체 응시자, 전년 비교는 전년에도 있던 종목끼리, 합격률은 응시자 100명 이상만", () => {
    const summary = fieldStatsSummary([entry("A", 1000, 800, 0.5), entry("B", 500, null, 0.2), entry("C", 300, 200, 0.7), entry("D", 50, 40, 0.99)], 2025);
    expect(summary).toEqual({
      year: 2025,
      examinees: 1850,
      comparable: { current: 1350, previous: 1040 },
      highest: { name: "C", slug: "C", rate: 0.7 },
      lowest: { name: "B", slug: "B", rate: 0.2 },
    });
  });

  it("합격률을 비교할 종목이 하나뿐이면 높은·낮은 종목을 말하지 않음", () => {
    expect(fieldStatsSummary([entry("A", 1000, null, 0.5)], 2025)?.highest).toBeNull();
  });
});
