import { describe, expect, it } from "vitest";
import { yearFraction } from "./poster";

describe("한 장 포스터", () => {
  it("날짜를 그해 안의 위치로 (1월 1일 0, 12월 31일 끝 1)", () => {
    expect(yearFraction("2027-01-01")).toBe(0);
    expect(yearFraction("2027-12-31", true)).toBe(1);
    expect(yearFraction("2028-12-31", true)).toBe(1); // 윤년
    expect(yearFraction("2026-07-02")).toBeCloseTo(182 / 365);
  });
});
