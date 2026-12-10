import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { estimateRounds, MAX_ESTIMATED_ROUNDS, partOfMonth, roughPeriod } from "./estimate";

const electric = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("예상 시기", () => {
  it("날짜를 초·중순·말로", () => {
    expect(partOfMonth("2026-01-05")).toBe("1월 초");
    expect(partOfMonth("2026-01-12")).toBe("1월 중순");
    expect(partOfMonth("2026-01-30")).toBe("1월 말");
  });

  it("기간은 시작~끝 시기, 같으면 하나", () => {
    expect(roughPeriod({ start: "2026-01-12", end: "2026-01-15" })).toBe("1월 중순");
    expect(roughPeriod({ start: "2026-01-30", end: "2026-03-03" })).toBe("1월 말~3월 초");
  });

  it("직전 해 회차마다 접수·시험·최종 발표 시기 (일 단위 날짜는 쓰지 않는다)", () => {
    const [first] = estimateRounds(electric);
    expect(first.round).toBe(1);
    expect(first.lines).toEqual([
      { label: "필기 접수", when: "1월 중순" },
      { label: "필기시험", when: "1월 말~3월 초" },
      { label: "실기 접수", when: "3월 말~4월 중순" },
      { label: "실기시험", when: "4월 중순~5월 초" },
      { label: "최종 합격발표", when: "6월 초" },
    ]);
    expect(JSON.stringify(estimateRounds(electric))).not.toMatch(/\d+\.\d+|\d{4}-/);
  });

  it("회차가 많으면 앞의 몇 회만", () => {
    const many = Array.from({ length: 10 }, (_, index) => ({ ...electric[0], round: index + 1 }));
    expect(estimateRounds(many)).toHaveLength(MAX_ESTIMATED_ROUNDS);
  });
});
