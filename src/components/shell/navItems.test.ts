import { describe, expect, it } from "vitest";
import { isActiveNav } from "./navItems";

describe("isActiveNav", () => {
  it("홈은 '/'와 종목 상세에서 활성", () => {
    expect(isActiveNav("/", "/")).toBe(true);
    expect(isActiveNav("/exam/전기기사", "/")).toBe(true);
    expect(isActiveNav("/calendar", "/")).toBe(false);
  });

  it("다른 메뉴는 경로가 같거나 하위일 때", () => {
    expect(isActiveNav("/ranking", "/ranking")).toBe(true);
    expect(isActiveNav("/rankings", "/ranking")).toBe(false);
  });
});
