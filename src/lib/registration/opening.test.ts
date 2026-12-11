import { describe, expect, it } from "vitest";
import type { ExamRound } from "../data/types";
import type { RoundGroup } from "../schedule/roundGroups";
import { nearestOpening, openingCountdown, registrationOpenings, TECHNICAL_OPENING_HOUR } from "./opening";

const round: ExamRound = {
  year: 2027,
  round: 1,
  description: "",
  writtenReg: { start: "2027-01-12", end: "2027-01-15" },
  writtenRegExtra: { start: "2027-01-24", end: "2027-01-25" },
  writtenExam: { start: "2027-02-07", end: "2027-03-04" },
  writtenPass: "2027-03-11",
  practicalReg: { start: "2027-03-23", end: "2027-03-26" },
  practicalExam: { start: "2027-04-19", end: "2027-05-09" },
  finalPass: "2027-06-05",
};
const group: RoundGroup = { key: "2027-1-abc", title: "기사·산업기사 2027년 제1회", label: "기사·산업기사", grades: ["기사", "산업기사"], round, qualificationCount: 230, examples: [] };
const openings = registrationOpenings([group]);
const written = openings[0];

describe("registrationOpenings", () => {
  it("정기 원서접수만(추가접수 제외), 시작일 순", () => {
    expect(openings.map((o) => o.kind)).toEqual(["필기 원서접수", "실기 원서접수"]);
    expect(written.isTechnical).toBe(true);
  });
});

describe("openingCountdown", () => {
  const at = (date: string, hour: number, minute = 0) => ({ date, minutes: hour * 60 + minute });

  it("시작 전날까지는 남은 날", () => {
    expect(openingCountdown(written, at("2027-01-05", 23, 59))).toEqual({ state: "days", days: 7 });
    expect(openingCountdown(written, at("2027-01-11", 9))).toEqual({ state: "days", days: 1 });
  });

  it(`첫날 ${TECHNICAL_OPENING_HOUR}시 전에는 남은 분, ${TECHNICAL_OPENING_HOUR}시부터 접수 중`, () => {
    expect(openingCountdown(written, at("2027-01-12", 9, 30))).toEqual({ state: "today", minutesLeft: 30 });
    expect(openingCountdown(written, at("2027-01-12", 10))).toEqual({ state: "open", daysLeft: 3 });
  });

  it("마감 당일까지 접수 중, 다음 날 끝", () => {
    expect(openingCountdown(written, at("2027-01-15", 17))).toEqual({ state: "open", daysLeft: 0 });
    expect(openingCountdown(written, at("2027-01-16", 0))).toEqual({ state: "closed" });
  });

  it("국가전문자격은 시각을 모르므로 첫날 0시부터 접수 중", () => {
    expect(openingCountdown({ ...written, isTechnical: false }, at("2027-01-12", 0))).toEqual({ state: "open", daysLeft: 3 });
  });
});

describe("nearestOpening", () => {
  it("7일 안에 시작하는 접수, 이미 열린 접수는 제외", () => {
    expect(nearestOpening(openings, "2027-01-04")).toBeNull();
    expect(nearestOpening(openings, "2027-01-05")?.kind).toBe("필기 원서접수");
    expect(nearestOpening(openings, "2027-01-13")).toBeNull();
    expect(nearestOpening(openings, "2027-03-20")?.kind).toBe("실기 원서접수");
  });
});
