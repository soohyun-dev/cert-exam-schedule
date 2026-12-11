import { describe, expect, it } from "vitest";
import { fittingFontSize } from "./ddayCard";

describe("공유 카드 글자 크기", () => {
  const measure = (characters: number) => (size: number) => size * characters;

  it("짧은 종목명은 가장 크게", () => {
    expect(fittingFontSize(measure(4), 888, 112, 64)).toBe(112);
  });

  it("긴 종목명은 한 줄에 들어가게 줄인다", () => {
    const size = fittingFontSize(measure(12), 888, 112, 64);
    expect(size * 12).toBeLessThanOrEqual(888);
    expect(size).toBeGreaterThan(64);
  });

  it("아주 길면 최소 크기", () => {
    expect(fittingFontSize(measure(40), 888, 112, 64)).toBe(64);
  });
});
