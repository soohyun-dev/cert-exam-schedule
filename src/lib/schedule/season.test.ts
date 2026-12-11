import { describe, expect, it } from "vitest";
import type { ExamRound, Grade, Qualification } from "../data/types";
import { CONTINUOUS_MIN_ROUNDS, adjacentMonths, examEventsInMonth, monthPagesOf, defaultMonthOn, firstDateOf, gradeSeason, monthPagePath, registrationBarsOf, registrationHighlightOn, registrationStateOn, registrationsByMonth, regularGroups } from "./season";

const qualification = (name: string, grade: Grade): Qualification =>
  ({ jmCd: name, name, slug: name, grade, field: grade, seriesName: grade }) as unknown as Qualification;

const round = (number: number, regStart: string, regEnd: string, examStart: string): ExamRound => ({
  year: 2027,
  round: number,
  description: `제${number}회`,
  writtenReg: { start: regStart, end: regEnd },
  writtenRegExtra: null,
  writtenExam: { start: examStart, end: examStart },
  writtenPass: null,
  practicalReg: null,
  practicalExam: null,
  finalPass: null,
});

const first = round(1, "2027-01-12", "2027-01-15", "2027-02-07");
const second = round(2, "2027-04-13", "2027-04-16", "2027-05-10");
const continuousRounds = Array.from({ length: CONTINUOUS_MIN_ROUNDS }, (_, i) => round(i + 10, `2027-0${(i % 9) + 1}-01`, `2027-0${(i % 9) + 1}-02`, `2027-0${(i % 9) + 1}-20`));

const entries = [
  { qualification: qualification("전기기사", "기사"), rounds: [second, first] },
  { qualification: qualification("정보처리기사", "기사"), rounds: [first, second] },
  { qualification: qualification("전기산업기사", "산업기사"), rounds: [first, second] },
  { qualification: qualification("제빵기능사", "기능사"), rounds: continuousRounds },
  { qualification: qualification("미공고기사", "기사"), rounds: [] },
];

describe("season", () => {
  it("firstDateOf: 회차의 가장 이른 날짜", () => {
    expect(firstDateOf(first)).toBe("2027-01-12");
  });

  it("regularGroups: 같은 일정끼리 묶고(기사·산업기사), 상시 시험·미공고 종목은 빼고, 시작일 순", () => {
    const groups = regularGroups(entries);
    expect(groups.map((g) => [g.title, g.qualificationCount])).toEqual([
      ["기사·산업기사 2027년 제1회", 3],
      ["기사·산업기사 2027년 제2회", 3],
    ]);
  });

  it("gradeSeason: 등급의 정기 회차와 상시 시험 종목을 나눈다", () => {
    expect(gradeSeason(entries, "기사").groups.map((g) => g.qualificationCount)).toEqual([2, 2]);
    expect(gradeSeason(entries, "기능사")).toMatchObject({
      groups: [],
      continuous: [{ name: "제빵기능사", roundCount: CONTINUOUS_MIN_ROUNDS }],
    });
  });

  it("registrationsByMonth: 접수 시작 월별로, 그해 접수만", () => {
    const lateRound = round(3, "2026-12-28", "2027-01-02", "2027-01-20");
    const groups = regularGroups([...entries, { qualification: qualification("특수기사", "기사"), rounds: [lateRound] }]);
    const months = registrationsByMonth(groups, 2027);
    expect(months.map((m) => [m.month, m.rows.map((r) => `${r.groupLabel} ${r.title}`)])).toEqual([
      [1, ["기사·산업기사 제1회 필기 원서접수"]],
      [4, ["기사·산업기사 제2회 필기 원서접수"]],
    ]);
    expect(months[0].rows[0].href).toBe(`/schedule/2027/${encodeURIComponent("기사")}`);
  });

  it("examEventsInMonth: 시험 시작일·발표일이 그달인 정기 회차만", () => {
    const withPass = { ...second, writtenPass: "2027-05-28" };
    const groups = regularGroups([{ qualification: qualification("전기기사", "기사"), rounds: [first, withPass] }]);
    const may = examEventsInMonth(groups, 2027, 5);
    expect(may.exams.map((r) => `${r.groupLabel} ${r.title}`)).toEqual(["기사 제2회 필기시험"]);
    expect(may.passes.map((r) => [r.title, r.period.start])).toEqual([["제2회 필기 합격발표", "2027-05-28"]]);
    expect(examEventsInMonth(groups, 2027, 3)).toEqual({ exams: [], passes: [] });
  });

  it("examEventsInMonth: 이름·내용·날짜가 같은 줄은 하나만", () => {
    const groups = regularGroups([{ qualification: qualification("전기기사", "기사"), rounds: [second] }]);
    const twin = groups.map((group) => ({ ...group, key: `${group.key}-twin` }));
    expect(examEventsInMonth([...groups, ...twin], 2027, 5).exams).toHaveLength(1);
  });

  it("registrationStateOn: 시작·마감 당일은 접수 중, 전날은 D-1, 다음 날은 마감", () => {
    const period = { start: "2027-01-12", end: "2027-01-15" };
    expect(registrationStateOn(period, "2027-01-11")).toEqual({ kind: "upcoming", daysUntil: 1 });
    expect(registrationStateOn(period, "2027-01-12")).toEqual({ kind: "open", daysLeft: 3 });
    expect(registrationStateOn(period, "2027-01-15")).toEqual({ kind: "open", daysLeft: 0 });
    expect(registrationStateOn(period, "2027-01-16")).toEqual({ kind: "closed" });
  });

  describe("defaultMonthOn", () => {
    const months = registrationsByMonth(regularGroups(entries), 2027); // 1월, 4월

    it("그해가 아니면 첫 달", () => {
      expect(defaultMonthOn(months, 2027, "2026-12-31")).toBe(1);
    });
    it("이번 달에 접수가 있으면 이번 달", () => {
      expect(defaultMonthOn(months, 2027, "2027-01-31")).toBe(1);
    });
    it("이번 달에 없으면 다음 접수가 있는 달", () => {
      expect(defaultMonthOn(months, 2027, "2027-02-01")).toBe(4);
    });
    it("다 지났으면 마지막 달, 접수가 없으면 null", () => {
      expect(defaultMonthOn(months, 2027, "2027-12-01")).toBe(4);
      expect(defaultMonthOn([], 2027, "2027-01-01")).toBeNull();
    });
  });

  describe("registrationHighlightOn", () => {
    const months = registrationsByMonth(regularGroups(entries), 2027);

    it("접수 중이면 접수 중인 것만", () => {
      expect(registrationHighlightOn(months, "2027-01-15")).toMatchObject({ open: [{ title: "제1회 필기 원서접수" }], next: null });
    });
    it("접수 중이 없으면 가장 가까운 다음 접수", () => {
      expect(registrationHighlightOn(months, "2027-01-16")).toMatchObject({ open: [], next: { title: "제2회 필기 원서접수" } });
    });
    it("다 지났으면 둘 다 없음", () => {
      expect(registrationHighlightOn(months, "2027-12-01")).toEqual({ open: [], next: null });
    });
  });

  it("registrationBarsOf: 단계까지 적고, 이름·기간이 같은 접수는 한 막대로 합친다", () => {
    const row = (key: string, groupLabel: string, stageLabel: string, start: string, end: string) => ({
      key,
      groupLabel,
      title: "",
      stageLabel,
      period: { start, end },
      href: "/",
    });
    const bars = registrationBarsOf([
      row("1", "공인중개사", "1차", "2026-08-03", "2026-10-02"),
      row("2", "공인중개사", "2차", "2026-08-03", "2026-10-02"),
      row("3", "기사·산업기사", "필기", "2026-07-20", "2026-07-23"),
      row("4", "기사·산업기사", "필기 추가", "2026-08-01", "2026-08-02"),
    ]);
    expect(bars.map((b) => b.label)).toEqual(["공인중개사 1차·2차", "기사·산업기사 필기", "기사·산업기사 필기 추가"]);
  });

  it("registrationsByMonth: 추가접수는 단계 이름에 '추가'를 붙인다", () => {
    const withExtra = { ...first, writtenRegExtra: { start: "2027-01-24", end: "2027-01-25" } };
    const months = registrationsByMonth(regularGroups([{ qualification: qualification("전기기사", "기사"), rounds: [withExtra] }]), 2027);
    expect(months[0].rows.map((r) => r.stageLabel)).toEqual(["필기", "필기 추가"]);
  });
});

describe("월별 원서접수 페이지", () => {
  const months = [3, 5, 9];

  it("페이지가 있는 달끼리 이전·다음", () => {
    expect(adjacentMonths(months, 5)).toEqual({ previous: 3, next: 9 });
    expect(adjacentMonths(months, 3)).toEqual({ previous: null, next: 5 });
    expect(adjacentMonths(months, 9)).toEqual({ previous: 5, next: null });
  });

  it("접수가 없어도 시험·발표가 있는 달은 페이지를 만든다", () => {
    // 제1회: 1월 접수 → 2월 시험, 제2회: 4월 접수 → 5월 시험
    const groups = regularGroups([{ qualification: qualification("전기기사", "기사"), rounds: [first, second] }]);
    expect(monthPagesOf(groups, 2027)).toEqual([1, 2, 4, 5]);
  });

  it("주소", () => {
    expect(monthPagePath(2027, 1)).toBe("/schedule/2027/month/1");
  });
});

