import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { baseYearOf, parseAgeXml, sumAcquisitions } from "./acquisitions";

describe("연령별 취득현황", () => {
  const { rows } = parseAgeXml(readFixture("age-qual-2025.xml"));
  const infoProcessing = rows.filter((row) => row.jmCd === "1320");

  it("yy6이 기준년도: 2025 정보처리기사 해별 합계 = 2025 실기 합격자 16,326명", () => {
    expect(infoProcessing.reduce((sum, row) => sum + (row.byYear.get(2025) ?? 0), 0)).toBe(16326);
    expect([...infoProcessing[0].byYear.keys()]).toEqual([2025, 2024, 2023, 2022, 2021]);
  });

  it("5세 단위를 10년 단위로 묶고, 고른 해만 더함", () => {
    const counts = sumAcquisitions(infoProcessing, [2025])["1320"];
    expect(counts.total).toBe(16326);
    expect(counts.ages["20대"]).toBe(4571 + 8276);
    expect(counts.ages["60대 이상"]).toBe(24 + 3);
  });
});

describe("baseYearOf", () => {
  it("최신 기준년도가 담는 5년은 그것으로, 그 앞은 해+4년 기준", () => {
    expect(baseYearOf(2025, 2025)).toBe(2025);
    expect(baseYearOf(2021, 2025)).toBe(2025);
    expect(baseYearOf(2020, 2025)).toBe(2024);
  });
});
