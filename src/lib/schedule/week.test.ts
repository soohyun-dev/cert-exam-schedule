import { describe, expect, it } from "vitest";
import { endOfWeek } from "./date";
import { splitOpenByWeek } from "./home";

const item = (end: string) => ({ window: { period: { end } } });

describe("이번 주 마감", () => {
  it("주는 월요일에 시작해 일요일에 끝난다", () => {
    expect(endOfWeek("2026-12-07")).toBe("2026-12-13"); // 월
    expect(endOfWeek("2026-12-11")).toBe("2026-12-13"); // 금
    expect(endOfWeek("2026-12-13")).toBe("2026-12-13"); // 일: 오늘이 주의 마지막 날
    expect(endOfWeek("2026-12-28")).toBe("2027-01-03"); // 연말을 넘는 주
  });

  it("일요일 마감까지 이번 주, 월요일 마감부터 다음 주 이후", () => {
    const { thisWeek, later } = splitOpenByWeek([item("2026-12-11"), item("2026-12-13"), item("2026-12-14")], "2026-12-11");
    expect(thisWeek.map((x) => x.window.period.end)).toEqual(["2026-12-11", "2026-12-13"]);
    expect(later.map((x) => x.window.period.end)).toEqual(["2026-12-14"]);
  });
});
