import { describe, expect, it } from "vitest";
import { layoutWeek, uniqueBars } from "./weekBars";

// 2026-08: 1일이 토요일. 둘째 주 = 8.2(일)~8.8(토)
const WEEK = ["2026-08-02", "2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06", "2026-08-07", "2026-08-08"];
const FIRST_WEEK = [null, null, null, null, null, null, "2026-08-01"];
const bar = (key: string, start: string, end: string) => ({ key, label: key, period: { start, end } });

describe("layoutWeek", () => {
  it("주 안의 기간은 시작 열과 길이로, 주를 넘으면 잘라서 이어짐 표시. 짧은 막대가 위 줄", () => {
    const { bars } = layoutWeek(WEEK, [bar("long", "2026-07-20", "2026-09-04"), bar("short", "2026-08-03", "2026-08-05")], 3);
    expect(bars.map((b) => [b.item.key, b.startCol, b.span, b.lane, b.continuesBefore, b.continuesAfter])).toEqual([
      ["short", 1, 3, 0, false, false],
      ["long", 0, 7, 1, true, true],
    ]);
  });

  it("줄이 모자라면 긴 막대가 먼저 가려진다", () => {
    const { bars, hiddenByCol } = layoutWeek(WEEK, [bar("long", "2026-07-20", "2026-09-04"), bar("short", "2026-08-03", "2026-08-05")], 1);
    expect(bars.map((b) => b.item.key)).toEqual(["short"]);
    expect(hiddenByCol).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it("겹치지 않으면 같은 줄을 다시 쓴다", () => {
    const { bars } = layoutWeek(WEEK, [bar("a", "2026-08-02", "2026-08-03"), bar("b", "2026-08-05", "2026-08-06")], 3);
    expect(bars.map((b) => b.lane)).toEqual([0, 0]);
  });

  it("줄이 모자라면 못 그린 막대를 열마다 센다", () => {
    const items = [bar("a", "2026-08-03", "2026-08-04"), bar("b", "2026-08-03", "2026-08-04"), bar("c", "2026-08-04", "2026-08-05")];
    const { bars, hiddenByCol } = layoutWeek(WEEK, items, 2);
    expect(bars.map((b) => b.item.key)).toEqual(["a", "b"]);
    expect(hiddenByCol).toEqual([0, 0, 1, 1, 0, 0, 0]);
  });

  it("달 밖 칸(null)이 있는 주는 달 안 날짜만 쓴다", () => {
    const { bars } = layoutWeek(FIRST_WEEK, [bar("a", "2026-07-30", "2026-08-02")], 3);
    expect(bars.map((b) => [b.startCol, b.span, b.continuesBefore, b.continuesAfter])).toEqual([[6, 1, true, true]]);
  });

  it("주와 겹치지 않는 기간은 빠진다", () => {
    expect(layoutWeek(WEEK, [bar("a", "2026-08-09", "2026-08-10")], 3).bars).toEqual([]);
  });
});

describe("uniqueBars", () => {
  it("이름과 기간이 같으면 하나만 남긴다", () => {
    const items = [
      { key: "1", label: "공인중개사", period: { start: "2026-08-03", end: "2026-10-02" } },
      { key: "2", label: "공인중개사", period: { start: "2026-08-03", end: "2026-10-02" } },
      { key: "3", label: "기술사", period: { start: "2026-08-03", end: "2026-10-02" } },
    ];
    expect(uniqueBars(items).map((i) => i.key)).toEqual(["1", "3"]);
  });
});
