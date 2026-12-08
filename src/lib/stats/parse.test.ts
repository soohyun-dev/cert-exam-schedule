import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { parseStatXml } from "./parse";

describe("parseStatXml", () => {
  it("전기기사 2025 필기: 기준년도부터 5년, 누계(6번째)는 버린다", () => {
    const series = parseStatXml(readFixture("stat-pi-2025-jm1150.xml"), 2025)!;
    expect(series.map((s) => s.year)).toEqual([2025, 2024, 2023, 2022, 2021]);
    expect(series[0]).toEqual({ year: 2025, received: 102657, examinees: 64080, passed: 19149 });
    expect(series[4]).toEqual({ year: 2021, received: 84588, examinees: 60500, passed: 13365 });
  });

  it("실기도 같은 형식", () => {
    expect(parseStatXml(readFixture("stat-si-2025-jm1150.xml"), 2025)![0]).toEqual({
      year: 2025,
      received: 47918,
      examinees: 41957,
      passed: 13918,
    });
  });

  it("집계 전인 해(2026)는 빈 응답 → null", () => {
    expect(parseStatXml(readFixture("stat-pi-2026-jm1150.xml"), 2026)).toBeNull();
  });

  it("오류 코드면 예외", () => {
    const xml = "<response><header><resultCode>30</resultCode><resultMsg>SERVICE KEY IS NOT REGISTERED</resultMsg></header></response>";
    expect(() => parseStatXml(xml, 2025)).toThrow("SERVICE KEY IS NOT REGISTERED");
  });
});
