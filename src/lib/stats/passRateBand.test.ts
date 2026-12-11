import { describe, expect, it } from "vitest";
import { passRateBandsOf } from "./passRateBand";
import type { RankingEntry } from "./ranking";

const entry = (jmCd: string, rate: number): RankingEntry => ({
  jmCd,
  name: jmCd,
  slug: jmCd,
  grade: "기사",
  examinees: 10_000,
  basis: "필기",
  previousExaminees: null,
  writtenPassRate: rate,
  practicalPassRate: rate,
});

describe("합격률 구간", () => {
  it("합격률 낮은 순으로 3등분", () => {
    const entries = [10, 20, 30, 40, 50, 60].map((rate, index) => entry(`q${index}`, rate));
    const bands = passRateBandsOf(entries);
    expect(["q0", "q1", "q2", "q3", "q4", "q5"].map((jmCd) => bands.get(jmCd))).toEqual(["low", "low", "mid", "mid", "high", "high"]);
  });
});
