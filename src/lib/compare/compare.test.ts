import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { compareSummary, MAX_COMPARE, parseCompareItems } from "./compare";

const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("compareSummary (전기기사 2026)", () => {
  it("접수 중이면 마감까지 남은 일수", () => {
    // 1회 필기 원서접수 01.12~01.15
    const summary = compareSummary(rounds, "2026-01-13");
    expect(summary.nextRegistration).toMatchObject({ kind: "필기 원서접수", isOpen: true, days: 2 });
    expect(summary.remainingRounds).toBe(3);
  });

  it("접수 전이면 시작까지 남은 일수", () => {
    const summary = compareSummary(rounds, "2026-01-01");
    expect(summary.nextRegistration).toMatchObject({ kind: "필기 원서접수", isOpen: false, days: 11 });
  });

  it("모든 일정이 끝나면 비어 있다", () => {
    const summary = compareSummary(rounds, "2026-12-31");
    expect(summary).toEqual({ nextEvent: null, nextRegistration: null, remainingRounds: 0 });
  });
});

describe("parseCompareItems", () => {
  const known = (slug: string) => slug !== "없는종목";

  it("쉼표로 나눈 slug, 중복·모르는 종목 제거", () => {
    expect(parseCompareItems("전기기사,정보처리기사,전기기사,없는종목", known)).toEqual(["전기기사", "정보처리기사"]);
  });

  it(`최대 ${MAX_COMPARE}개, 비었으면 빈 목록`, () => {
    expect(parseCompareItems("a,b,c,d", known)).toHaveLength(MAX_COMPARE);
    expect(parseCompareItems(null, known)).toEqual([]);
  });
});
