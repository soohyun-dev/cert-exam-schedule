import { describe, expect, it } from "vitest";
import type { Grade, Qualification } from "../data/types";
import { buildRanking, headlineExaminees, MIN_EXAMINEES_FOR_PASS_RATE, passRate, rankingBarRatio, rankOf, sortRanking, type RankingEntry } from "./ranking";
import type { StatsEntry, StatsSnapshot, YearCounts } from "./types";

const q = (jmCd: string, name: string, grade: Grade): Qualification => ({ jmCd, name, slug: name, grade, field: "", subField: "" });
const counts = (year: number, examinees: number, passed: number): YearCounts => ({ year, received: examinees, examinees, passed });
const entry = (written: YearCounts[] | null, practical: YearCounts[] | null): StatsEntry => ({ baseYear: 2025, written, practical, fetchedAt: "" });

const QUALIFICATIONS = [q("1", "전기기사", "기사"), q("2", "정보처리기사", "기사"), q("3", "한식조리기능사", "기능사"), q("4", "신설기사", "기사"), q("5", "실기만기능사", "기능사"), q("6", "희귀기사", "기사")];
const SNAPSHOT: StatsSnapshot = {
  version: 1,
  refreshedAt: "",
  targetYear: 2025,
  displayYear: 2025,
  items: {
    "1": entry([counts(2025, 64080, 19149), counts(2024, 57417, 15005)], [counts(2025, 41957, 13918)]),
    "2": entry([counts(2025, 66308, 43132)], [counts(2025, 50000, 10000)]),
    "3": entry([counts(2025, 30000, 15000)], [counts(2025, 40000, 20000)]),
    "4": entry(null, null),
    "5": entry([counts(2025, 0, 0)], [counts(2025, 500, 450), counts(2024, 400, 300)]),
    "6": entry([counts(2025, 20, 20)], [counts(2025, 10, 10)]),
  },
};
const ranking = buildRanking(QUALIFICATIONS, SNAPSHOT, 2025);

describe("buildRanking", () => {
  it("응시자 많은 순, 응시자 없는 종목(신설)은 뺀다", () => {
    expect(ranking.map((e) => e.name)).toEqual(["정보처리기사", "전기기사", "한식조리기능사", "실기만기능사", "희귀기사"]);
  });

  it("전년 대비와 합격률", () => {
    expect(ranking[1]).toMatchObject({ examinees: 64080, basis: "필기", previousExaminees: 57417 });
    expect(ranking[1].writtenPassRate).toBeCloseTo(0.2988, 3);
    expect(ranking[1].practicalPassRate).toBeCloseTo(0.3317, 3);
  });

  it("필기 응시자가 없으면 실기 기준", () => {
    expect(ranking.find((e) => e.name === "실기만기능사")).toMatchObject({ examinees: 500, basis: "실기", previousExaminees: 400 });
  });
});

describe("sortRanking", () => {
  it("등급 필터", () => {
    expect(sortRanking(ranking, "examinees", "기능사").map((e) => e.name)).toEqual(["한식조리기능사", "실기만기능사"]);
  });

  it(`합격률 순위는 응시자 ${MIN_EXAMINEES_FOR_PASS_RATE}명 이상만 (희귀기사 100% 제외)`, () => {
    expect(sortRanking(ranking, "passRateHigh").map((e) => e.name)).toEqual(["실기만기능사", "한식조리기능사", "전기기사", "정보처리기사"]);
    expect(sortRanking(ranking, "passRateLow")[0].name).toBe("정보처리기사");
  });
});

describe("rankOf", () => {
  it("전체·등급 내 순위", () => {
    expect(rankOf(ranking, "1")).toEqual({ overall: 2, inGrade: 2, gradeTotal: 3 });
    expect(rankOf(ranking, "4")).toBeNull();
  });
});

describe("helpers", () => {
  it("passRate: 응시자 0명이면 null", () => {
    expect(passRate(counts(2025, 0, 0))).toBeNull();
    expect(passRate(null)).toBeNull();
  });

  it("headlineExaminees: 둘 다 없으면 null", () => {
    expect(headlineExaminees(entry(null, null), 2025)).toBeNull();
  });
});

describe("rankingBarRatio", () => {
  const entry = { examinees: 500, practicalPassRate: 0.25 } as RankingEntry;

  it("응시자 순은 가장 많은 종목 대비 비율", () => {
    expect(rankingBarRatio(entry, "examinees", 1000)).toBe(0.5);
    expect(rankingBarRatio(entry, "examinees", 0)).toBe(0);
  });

  it("합격률 순은 최종 합격률 그대로, 없으면 0", () => {
    expect(rankingBarRatio(entry, "passRateLow", 1000)).toBe(0.25);
    expect(rankingBarRatio({ ...entry, practicalPassRate: null }, "passRateHigh", 1000)).toBe(0);
  });
});
