import { describe, expect, it } from "vitest";
import { roundNameOf, roundTitleOf } from "./roundName";

describe("회차 이름", () => {
  it("보통 회차는 제N회", () => {
    expect(roundNameOf(3)).toBe("제3회");
    expect(roundTitleOf(2026, 3)).toBe("2026년 제3회");
  });

  it("시행회차 0은 실기 단독 회차", () => {
    expect(roundNameOf(0)).toBe("실기 단독 회차");
    expect(roundTitleOf("2026", "0")).toBe("2026년 실기 단독 회차");
  });
});
