import { describe, expect, it } from "vitest";
import { isOtherPage } from "./navigationStart";

const CURRENT = new URL("https://exammoa.kr/report/2025");

describe("isOtherPage", () => {
  it("다른 경로·검색 조건이면 다른 페이지", () => {
    expect(isOtherPage("/ranking", CURRENT)).toBe(true);
    expect(isOtherPage("/report/2025?view=all", CURRENT)).toBe(true);
  });

  it("같은 페이지 안 #이동은 아님", () => {
    expect(isOtherPage("/report/2025#top", CURRENT)).toBe(false);
    expect(isOtherPage("#stats", CURRENT)).toBe(false);
  });
});
