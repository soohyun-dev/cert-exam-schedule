import { describe, expect, it } from "vitest";
import type { ExamRound, Grade, Qualification } from "../data/types";
import { CONTINUOUS_MIN_ROUNDS, firstDateOf, gradeSeason, registrationsByMonth, regularGroups } from "./season";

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
    expect(months.map((m) => [m.month, m.items.map((i) => `${i.group.title} ${i.label}`)])).toEqual([
      [1, ["기사·산업기사 2027년 제1회 필기 원서접수"]],
      [4, ["기사·산업기사 2027년 제2회 필기 원서접수"]],
    ]);
  });
});
