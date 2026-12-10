import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { Qualification } from "../data/types";
import { addDays, monthRangeOf } from "./date";
import { examStateOf, examsThisMonth, openRegistrations, passAnnouncementsOn, splitExamsByState, upcomingRegistrations } from "./home";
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

// 기사 1~3회 + 기능사 0~4회 (실제 2026 데이터)
const groups = buildRoundGroups([
  { qualification: qualification("전기기사", "기사"), rounds: roundsOf("schd-2026-T-jm1150.json") },
  { qualification: qualification("전기기능사", "기능사"), rounds: roundsOf("schd-2026-T-jm7780.json") },
]);

describe("openRegistrations", () => {
  it("접수 마감 당일까지 포함, 마감까지 남은 일수", () => {
    // 기사 1회 필기 01.12~01.15
    const open = openRegistrations(groups, "2026-01-15");
    expect(open.map((o) => `${o.group.title} ${o.window.kind}`)).toContain("기사 2026년 제1회 필기 원서접수");
    expect(open.find((o) => o.group.round.round === 1 && o.window.kind === "필기 원서접수")?.days).toBe(0);
  });

  it("마감 다음 날에는 빠진다", () => {
    const open = openRegistrations(groups, "2026-01-16");
    expect(open.some((o) => o.group.title === "기사 2026년 제1회")).toBe(false);
  });

  it("마감이 가까운 순으로 정렬", () => {
    // 03.17: 기능사 2회 필기(~03.20, D-3)와 기사 1회 실기(03.23~)는 아직, 기능사 1회 실기는 03.09에 끝남
    const open = openRegistrations(groups, "2026-03-17");
    const days = open.map((o) => o.days);
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });
});

describe("upcomingRegistrations", () => {
  it("내일부터 30일 안에 시작하는 접수, 시작까지 남은 일수", () => {
    // 2026-01-01 기준: 기능사 1회 필기 01.06(D-5), 기사 1회 필기 01.12(D-11), 기능사 추가 01.14 ...
    const upcoming = upcomingRegistrations(groups, "2026-01-01");
    expect(upcoming[0]).toMatchObject({ days: 5, window: { kind: "필기 원서접수" } });
    expect(upcoming[0].group.title).toBe("기능사 2026년 제1회");
    expect(upcoming.every((u) => u.days >= 1 && u.days <= 30)).toBe(true);
  });

  it("오늘 시작하는 접수는 '접수 중'이므로 제외", () => {
    expect(upcomingRegistrations(groups, "2026-01-12").some((u) => u.window.period.start === "2026-01-12")).toBe(false);
  });

  it("남은 일정이 없으면 빈 배열", () => {
    expect(upcomingRegistrations(groups, "2026-12-20")).toEqual([]);
  });
});

describe("examsThisMonth", () => {
  it("이번 달에 시험 기간이 걸친 회차, 끝난 시험은 뒤로", () => {
    // 2026년 5월: 기사 1회 실기(04.18~05.06, 종료), 기사 2회 필기(05.09~05.29), 기능사 2회 실기(05.30~06.14)
    const exams = examsThisMonth(groups, "2026-05-10").map((e) => `${e.group.title} ${e.window.kind}`);
    expect(exams).toEqual(["기사 2026년 제2회 필기시험", "기능사 2026년 제2회 실기시험", "기사 2026년 제1회 실기시험"]);
  });
});

describe("splitExamsByState", () => {
  it("진행 중·예정·끝남으로 나눈다 (시작·종료일 포함)", () => {
    const split = splitExamsByState(examsThisMonth(groups, "2026-05-10"), "2026-05-10");
    const titles = (items: typeof split.ongoing) => items.map((e) => `${e.group.title} ${e.window.kind}`);
    expect(titles(split.ongoing)).toEqual(["기사 2026년 제2회 필기시험"]);
    expect(titles(split.upcoming)).toEqual(["기능사 2026년 제2회 실기시험"]);
    expect(titles(split.ended)).toEqual(["기사 2026년 제1회 실기시험"]);
  });

  it("examStateOf: 시작일·종료일 당일은 진행 중", () => {
    const period = { start: "2026-05-09", end: "2026-05-29" };
    expect(examStateOf(period, "2026-05-08")).toBe("upcoming");
    expect(examStateOf(period, "2026-05-09")).toBe("ongoing");
    expect(examStateOf(period, "2026-05-29")).toBe("ongoing");
    expect(examStateOf(period, "2026-05-30")).toBe("ended");
  });
});

describe("date helpers", () => {
  it("monthRangeOf: 2월·12월 마지막 날", () => {
    expect(monthRangeOf("2026-02-10")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(monthRangeOf("2028-02-10").end).toBe("2028-02-29");
    expect(monthRangeOf("2026-12-31")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });

  it("addDays: 달·해 넘김", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-31", 30)).toBe("2026-03-02");
  });
});

describe("passAnnouncementsOn", () => {
  it("오늘이 발표일인 회차와 발표 이름", () => {
    // 기사 1회 최종 합격발표 06.05
    const today = passAnnouncementsOn(groups, "2026-06-05");
    expect(today.map((a) => `${a.group.title} ${a.label}`)).toContain("기사 2026년 제1회 최종 합격발표");
    expect(passAnnouncementsOn(groups, "2026-06-04").some((a) => a.group.title === "기사 2026년 제1회")).toBe(false);
  });
});

