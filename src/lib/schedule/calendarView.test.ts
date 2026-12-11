import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { Qualification } from "../data/types";
import { buildMonthAgenda, filterByGrade, filterByMembers, monthGrid, shiftMonth, yearMonthOf } from "./calendarView";
import { buildRoundGroups } from "./roundGroups";

const roundsOf = (fixture: string) => normalizeRounds(parseScheduleJson(readFixture(fixture)).items);
const qualification = (name: string, grade: Qualification["grade"]): Qualification => ({
  jmCd: name,
  name,
  slug: name,
  grade,
  field: "",
  subField: "",
});

const groups = buildRoundGroups([
  { qualification: qualification("전기기사", "기사"), rounds: roundsOf("schd-2026-T-jm1150.json") },
  { qualification: qualification("전기산업기사", "산업기사"), rounds: roundsOf("schd-2026-T-jm1150.json") },
  { qualification: qualification("전기기능사", "기능사"), rounds: roundsOf("schd-2026-T-jm7780.json") },
]);

describe("filterByMembers", () => {
  it("내 종목이 들어 있는 회차 묶음만 (대표 종목에 없어도 전체 종목 색인으로)", () => {
    const members = Object.fromEntries(groups.map((group) => [group.key, [...group.examples, { name: "숨은종목", slug: "숨은종목" }]]));
    const first = groups[0];
    members[first.key] = [{ name: "숨은종목", slug: "숨은종목" }];
    expect(filterByMembers(groups, members, ["숨은종목"])).toHaveLength(groups.length);
    expect(filterByMembers(groups, members, [first.examples[0].slug]).map((g) => g.key)).not.toContain(first.key);
    expect(filterByMembers(groups, members, [])).toEqual([]);
  });
});

describe("filterByGrade", () => {
  it("null이면 전체", () => {
    expect(filterByGrade(groups, null)).toHaveLength(groups.length);
  });

  it("산업기사를 고르면 기사·산업기사 묶음이 나온다", () => {
    const filtered = filterByGrade(groups, "산업기사");
    expect(filtered).toHaveLength(3);
    expect(filtered.every((g) => g.title.startsWith("기사·산업기사"))).toBe(true);
  });

  it("기능사만", () => {
    expect(filterByGrade(groups, "기능사").every((g) => g.grades.includes("기능사"))).toBe(true);
  });
});

describe("buildMonthAgenda", () => {
  // 2026년 1월: 기사 1회 필기 접수(01.12~15)·추가(01.24~25)·필기시험(01.30~03.03),
  // 기능사 1회 필기 접수(01.06~09)·추가(01.14~15)·필기시험(01.20~24)·발표(01.30)
  const agenda = buildMonthAgenda(groups, "2026-01");

  it("그달에 걸친 일정을 시작일 순으로", () => {
    const starts = agenda.items.map((i) => i.window.period.start);
    expect(starts).toEqual([...starts].sort());
    expect(agenda.items[0]).toMatchObject({ category: "registration", window: { kind: "필기 원서접수", period: { start: "2026-01-06" } } });
  });

  it("다음 달로 넘어가는 시험도 포함 (기사 필기 01.30~03.03)", () => {
    expect(agenda.items.some((i) => i.window.kind === "필기시험" && i.window.period.end === "2026-03-03")).toBe(true);
  });

  it("날짜별 일정 종류: 접수·시험·발표 순서", () => {
    expect(agenda.categoriesByDate["2026-01-12"]).toEqual(["registration"]);
    // 01.30: 기사 필기시험 시작 + 기능사 필기 발표
    expect(agenda.categoriesByDate["2026-01-30"]).toEqual(["exam", "result"]);
    expect(agenda.categoriesByDate["2026-01-01"]).toBeUndefined();
  });

  it("달 밖의 날짜는 표시하지 않는다", () => {
    expect(Object.keys(agenda.categoriesByDate).every((d) => d.startsWith("2026-01"))).toBe(true);
  });
});

describe("monthGrid", () => {
  it("2026년 3월: 일요일 시작, 1일이 일요일", () => {
    const weeks = monthGrid("2026-03");
    expect(weeks[0][0]).toBe("2026-03-01");
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it("2026년 1월: 1일이 목요일이라 앞에 빈칸 4개", () => {
    const [firstWeek] = monthGrid("2026-01");
    expect(firstWeek.slice(0, 4)).toEqual([null, null, null, null]);
    expect(firstWeek[4]).toBe("2026-01-01");
  });
});

describe("month helpers", () => {
  it("shiftMonth: 해 넘김", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("yearMonthOf", () => {
    expect(yearMonthOf("2026-03-17")).toBe("2026-03");
  });
});
