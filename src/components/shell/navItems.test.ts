import { describe, expect, it } from "vitest";
import { isActiveNav } from "./navItems";

describe("isActiveNav", () => {
  it("홈은 '/'에서만 활성, 메뉴에 없는 종목 상세에서는 어느 메뉴도 켜지 않는다", () => {
    expect(isActiveNav("/", "/")).toBe(true);
    expect(isActiveNav("/exam/전기기사", "/")).toBe(false);
    expect(isActiveNav("/exam/전기기사", "/calendar")).toBe(false);
    expect(isActiveNav("/calendar", "/")).toBe(false);
  });

  it("다른 메뉴는 경로가 같거나 하위일 때", () => {
    expect(isActiveNav("/ranking", "/ranking")).toBe(true);
    expect(isActiveNav("/rankings", "/ranking")).toBe(false);
  });
});
