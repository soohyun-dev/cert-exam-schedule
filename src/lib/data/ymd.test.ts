import { describe, expect, it } from "vitest";
import { parsePeriod, parseYmd } from "./ymd";

describe("parseYmd", () => {
  it("YYYYMMDD를 ISO 날짜로 바꾼다", () => {
    expect(parseYmd("20260112")).toBe("2026-01-12");
    expect(parseYmd(20260112)).toBe("2026-01-12");
  });

  it("빈 값·잘못된 값은 null", () => {
    expect(parseYmd("")).toBeNull();
    expect(parseYmd(undefined)).toBeNull();
    expect(parseYmd("2026-01-12")).toBeNull();
    expect(parseYmd("20261340")).toBeNull();
  });
});

describe("parsePeriod", () => {
  it("둘 다 있으면 기간", () => {
    expect(parsePeriod("20260112", "20260115")).toEqual({ start: "2026-01-12", end: "2026-01-15" });
  });

  it("한쪽만 있으면 그날 하루", () => {
    expect(parsePeriod("20261127", "")).toEqual({ start: "2026-11-27", end: "2026-11-27" });
  });

  it("둘 다 없으면 null", () => {
    expect(parsePeriod("", "")).toBeNull();
  });
});
