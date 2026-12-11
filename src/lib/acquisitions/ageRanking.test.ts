import { describe, expect, it } from "vitest";
import type { Qualification } from "../data/types";
import { acquisitionSummary, agePagePath, ageRanking, findAgeGroup } from "./ageRanking";

const qualification = (jmCd: string, name: string): Qualification => ({ jmCd, name, slug: name, grade: "기사" }) as Qualification;

describe("연령대 순위", () => {
  const items = {
    A: { total: 1000, ages: { "20대": 700, "30대": 300 } },
    B: { total: 3000, ages: { "20대": 900, "40대": 2100 } },
    C: { total: 50, ages: { "30대": 50 } },
  };
  const qualifications = [qualification("A", "가"), qualification("B", "나"), qualification("C", "다")];

  it("그 연령대 취득자 수가 많은 순, 비중은 종목 안에서", () => {
    expect(ageRanking(items, qualifications, "20대")).toEqual([
      { name: "나", slug: "나", grade: "기사", count: 900, share: 0.3 },
      { name: "가", slug: "가", grade: "기사", count: 700, share: 0.7 },
    ]);
  });

  it("종목 한 줄: 가장 많은 연령대와 비중, 취득자 100명 미만이면 없음", () => {
    expect(acquisitionSummary(items.A)).toEqual({ topAge: "20대", topShare: 0.7 });
    expect(acquisitionSummary(items.C)).toBeNull();
  });

  it("주소는 띄어쓰기 없이", () => {
    expect(agePagePath("60대 이상")).toBe(`/ranking/age/${encodeURIComponent("60대이상")}`);
    expect(findAgeGroup("60대이상")).toBe("60대 이상");
  });
});
