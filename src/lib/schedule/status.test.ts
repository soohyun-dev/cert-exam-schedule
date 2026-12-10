import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { ExamRound } from "../data/types";
import { daysBetween, formatDday, formatShortDate, toSeoulDate } from "./date";
import { getNextEvent, getRoundStatus, statusLabel } from "./status";

const load = (fixture: string) => normalizeRounds(parseScheduleJson(readFixture(fixture)).items);

// 전기기사 2026 1회 (실제 데이터)
// 필기접수 01.12~01.15 / 추가 01.24~01.25 / 필기시험 01.30~03.03 / 필기발표 03.11
// 실기접수 03.23~04.13 / 실기시험 04.18~05.06 / 최종발표 06.05
const elec = load("schd-2026-T-jm1150.json");
const r1 = elec[0];

/** 서울 시각 문자열 → Date */
const kst = (s: string) => new Date(`${s}+09:00`);
const statusAt = (round: ExamRound, kstTime: string) => getRoundStatus(round, toSeoulDate(kst(kstTime)));

describe("서울 기준 날짜 (자정 경계)", () => {
  it("UTC 14:59:59는 서울 23:59:59 → 같은 날", () => {
    expect(toSeoulDate(new Date("2026-01-15T14:59:59Z"))).toBe("2026-01-15");
  });
  it("UTC 15:00:00은 서울 다음 날 00:00", () => {
    expect(toSeoulDate(new Date("2026-01-15T15:00:00Z"))).toBe("2026-01-16");
  });
  it("연말 자정: 서울은 이미 새해", () => {
    expect(toSeoulDate(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
  });
});

describe("상태 배지 – 날짜 경계", () => {
  it("접수 시작 전날 23:59 → 접수 예정, 시작일 00:00 → 접수 중", () => {
    expect(statusAt(r1, "2026-01-11T23:59:59")).toEqual({ badge: "접수 예정", stage: "필기" });
    expect(statusAt(r1, "2026-01-12T00:00:00")).toEqual({ badge: "접수 중", stage: "필기" });
  });

  it("접수 마감 당일 23:59까지 접수 중, 다음 날 00:00부터 마감", () => {
    expect(statusAt(r1, "2026-01-15T09:00:00")).toEqual({ badge: "접수 중", stage: "필기" });
    expect(statusAt(r1, "2026-01-15T23:59:59")).toEqual({ badge: "접수 중", stage: "필기" });
    expect(statusAt(r1, "2026-01-16T00:00:00")).toEqual({ badge: "마감", stage: "필기" });
  });

  it("추가접수 기간에는 다시 접수 중(extra), 끝나면 마감", () => {
    expect(statusAt(r1, "2026-01-23T23:59:59")).toEqual({ badge: "마감", stage: "필기" });
    expect(statusAt(r1, "2026-01-24T00:00:00")).toEqual({ badge: "접수 중", stage: "필기", extra: true });
    expect(statusAt(r1, "2026-01-25T23:59:59")).toEqual({ badge: "접수 중", stage: "필기", extra: true });
    expect(statusAt(r1, "2026-01-26T00:00:00")).toEqual({ badge: "마감", stage: "필기" });
  });

  it("필기시험 기간 마지막 날까지 마감(필기), 다음 날은 실기 접수 예정", () => {
    expect(statusAt(r1, "2026-03-03T23:59:59")).toEqual({ badge: "마감", stage: "필기" });
    expect(statusAt(r1, "2026-03-04T00:00:00")).toEqual({ badge: "접수 예정", stage: "실기" });
  });

  it("실기 접수 기간 → 접수 중(실기), 마감 다음 날 → 마감(실기)", () => {
    expect(statusAt(r1, "2026-03-23T00:00:00")).toEqual({ badge: "접수 중", stage: "실기" });
    expect(statusAt(r1, "2026-04-13T23:59:59")).toEqual({ badge: "접수 중", stage: "실기" });
    expect(statusAt(r1, "2026-04-14T00:00:00")).toEqual({ badge: "마감", stage: "실기" });
  });

  it("실기시험이 끝나면 최종 발표일(당일 포함)까지 발표 대기, 다음 날부터 시험 완료", () => {
    expect(statusAt(r1, "2026-05-06T23:59:59")).toEqual({ badge: "마감", stage: "실기" });
    expect(statusAt(r1, "2026-05-07T00:00:00")).toEqual({ badge: "발표 대기", stage: null });
    expect(statusAt(r1, "2026-06-05T12:00:00")).toEqual({ badge: "발표 대기", stage: null });
    expect(statusAt(r1, "2026-06-06T00:00:00")).toEqual({ badge: "시험 완료", stage: null });
  });

  it("UTC 기준이면 틀리는 시각: 서울 1/16 08:59(UTC 1/15 23:59)는 이미 마감", () => {
    const today = toSeoulDate(new Date("2026-01-15T23:59:00Z"));
    expect(today).toBe("2026-01-16");
    expect(getRoundStatus(r1, today).badge).toBe("마감");
  });

  it("실기 단독 회차(전기기능사 0회)는 실기부터 판단", () => {
    const zero = load("schd-2026-T-jm7780.json").find((r) => r.round === 0)!;
    expect(getRoundStatus(zero, "2026-05-10")).toEqual({ badge: "접수 예정", stage: "실기" });
    expect(getRoundStatus(zero, "2026-05-14")).toEqual({ badge: "접수 중", stage: "실기" });
    expect(getRoundStatus(zero, "2026-06-25").badge).toMatch(/발표 대기|시험 완료/);
    expect(getRoundStatus(zero, "2026-12-31")).toEqual({ badge: "시험 완료", stage: null });
  });

  it("실기 일정이 없는 회차는 필기시험이 끝나면 필기 발표일까지 발표 대기", () => {
    const round: ExamRound = { ...r1, practicalReg: null, practicalExam: null, finalPass: null };
    expect(getRoundStatus(round, "2026-03-04")).toEqual({ badge: "발표 대기", stage: null });
    expect(getRoundStatus(round, "2026-03-12")).toEqual({ badge: "시험 완료", stage: null });
  });

  it("발표일이 없으면 시험이 끝나는 대로 시험 완료", () => {
    const round: ExamRound = { ...r1, practicalReg: null, practicalExam: null, finalPass: null, writtenPass: null };
    expect(getRoundStatus(round, "2026-03-04")).toEqual({ badge: "시험 완료", stage: null });
  });
});

describe("D-day / 다음 일정", () => {
  it("formatDday", () => {
    expect(formatDday(0)).toBe("D-DAY");
    expect(formatDday(3)).toBe("D-3");
    expect(formatDday(-2)).toBe("D+2");
  });

  it("daysBetween은 달력 날짜 차이", () => {
    expect(daysBetween("2026-01-12", "2026-01-15")).toBe(3);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("접수 마감 당일에는 다음 일정이 '필기 원서접수 마감 D-DAY'", () => {
    const e = getNextEvent(elec, "2026-01-15")!;
    expect(e.label).toBe("필기 원서접수 마감");
    expect(e.days).toBe(0);
    expect(formatDday(e.days)).toBe("D-DAY");
  });

  it("마감 다음 날 자정이 지나면 다음 일정은 추가접수 시작 (D-8)", () => {
    const today = toSeoulDate(kst("2026-01-16T00:00:00"));
    const e = getNextEvent(elec, today)!;
    expect(e.label).toBe("필기 추가접수 시작");
    expect(e.date).toBe("2026-01-24");
    expect(e.days).toBe(8);
  });

  it("회차를 넘어 가장 가까운 일정을 찾는다 (1회 최종발표 06.05 vs 2회 실기접수 06.22)", () => {
    const e = getNextEvent(elec, "2026-06-01")!;
    expect(e.label).toBe("최종 합격발표");
    expect(e.round.round).toBe(1);
    expect(e.days).toBe(4);
  });

  it("남은 일정이 없으면 null", () => {
    expect(getNextEvent(elec, "2026-12-12")).toBeNull();
  });

  it("formatShortDate는 요일을 붙인다", () => {
    expect(formatShortDate("2026-01-12")).toBe("1.12(월)");
  });
});

describe("statusLabel", () => {
  it("단계와 배지를 합친다", () => {
    expect(statusLabel({ badge: "접수 중", stage: "필기" })).toBe("필기 접수 중");
    expect(statusLabel({ badge: "접수 중", stage: "필기", extra: true })).toBe("필기 추가접수 중");
    expect(statusLabel({ badge: "시험 완료", stage: null })).toBe("시험 완료");
  });
});
