import { describe, expect, it } from "vitest";
import { relativeDayLabel } from "./date";

describe("relativeDayLabel (한국시간 날짜 기준)", () => {
  it("같은 날이면 오늘", () => {
    expect(relativeDayLabel("2026-12-08T19:02:00.000Z", "2026-12-09")).toBe("오늘"); // 12-09 04:02 KST
  });

  it("UTC로는 같은 날이어도 한국시간 자정을 넘기면 어제", () => {
    expect(relativeDayLabel("2026-12-08T14:59:00.000Z", "2026-12-09")).toBe("어제"); // 12-08 23:59 KST
  });

  it("이틀 이상이면 N일 전", () => {
    expect(relativeDayLabel("2026-12-05T19:00:00.000Z", "2026-12-09")).toBe("3일 전");
  });
});
