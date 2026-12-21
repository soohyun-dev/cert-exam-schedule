import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseAnnouncedPlan, planAnnouncementOf, planRoundsOf, withAnnouncedPlan, type AnnouncedPlan } from "./announcedPlan";
import type { Snapshot } from "./snapshot";
import type { ExamRound, Qualification } from "./types";

const 기사 = { start: "2027-01-18", end: "2027-01-21" };

const plan: AnnouncedPlan = {
  year: 2027,
  source: { title: "2027년도 국가기술자격 검정 시행계획", notice: "공고 제2026-195호", announcedOn: "2026-11-27" },
  rounds: [
    { grade: "기사", round: 1, writtenReg: 기사, writtenExam: { start: "2027-02-12", end: "2027-03-02" }, writtenPass: "2027-03-10", practicalReg: { start: "2027-03-22", end: "2027-03-25" }, practicalExam: { start: "2027-04-17", end: "2027-05-04" }, finalPass: "2027-06-04", finalPassSecond: "2027-06-11" },
    { grade: "기능사", round: 2, writtenReg: { start: "2027-03-15", end: "2027-03-19" }, writtenExam: { start: "2027-04-03", end: "2027-04-08" }, writtenPass: "2027-04-21", practicalReg: { start: "2027-04-26", end: "2027-04-29" }, practicalExam: { start: "2027-05-29", end: "2027-06-13" }, finalPass: "2027-06-25", finalPassSecond: "2027-07-02" },
  ],
  members: {
    "2001": { name: "가스산업기사", rounds: [1] },
    "7001": { name: "미장기능사", rounds: [2], noWritten: true },
    "7002": { name: "궤도장비정비기능사", rounds: [], notHeld: true },
    "7003": { name: "한식조리기능사", rounds: [], always: true },
  },
};

const qualification = (jmCd: string, name: string, grade: Qualification["grade"]): Qualification => ({ jmCd, name, slug: name, grade, field: "", subField: "" });
const 가스산업기사 = qualification("2001", "가스산업기사", "산업기사");
const 미장기능사 = qualification("7001", "미장기능사", "기능사");
const 궤도장비정비기능사 = qualification("7002", "궤도장비정비기능사", "기능사");
const 한식조리기능사 = qualification("7003", "한식조리기능사", "기능사");
const 공고없는종목 = qualification("9999", "없는기능사", "기능사");

function snapshotWith(schedules: Snapshot["schedules"]): Snapshot {
  return {
    version: 1,
    refreshedAt: "2026-12-20T00:00:00.000Z",
    years: [2026, 2027],
    yearDigests: {},
    qualifications: [가스산업기사, 미장기능사, 궤도장비정비기능사, 한식조리기능사, 공고없는종목],
    schedules,
  };
}

describe("시행계획 공고 회차", () => {
  it("산업기사는 공고의 기사 회차를 API와 같은 모양으로 쓴다", () => {
    expect(planRoundsOf(plan, 가스산업기사)).toEqual([
      {
        year: 2027,
        round: 1,
        description: "국가기술자격 기사 (2027년도 제1회)",
        writtenReg: 기사,
        writtenRegExtra: null,
        writtenExam: { start: "2027-02-12", end: "2027-03-02" },
        writtenPass: "2027-03-10",
        practicalReg: { start: "2027-03-22", end: "2027-03-25" },
        practicalExam: { start: "2027-04-17", end: "2027-05-04" },
        finalPass: "2027-06-04",
      },
    ]);
  });

  it("필기시험이 없는 종목은 필기 일정을 비운다", () => {
    const [round] = planRoundsOf(plan, 미장기능사)!;
    expect(round.writtenReg).toBeNull();
    expect(round.writtenExam).toBeNull();
    expect(round.writtenPass).toBeNull();
    expect(round.practicalExam).toEqual({ start: "2027-05-29", end: "2027-06-13" });
  });

  it("안내에는 출처와 실기 2차 발표일을 담는다", () => {
    expect(planAnnouncementOf(plan, 가스산업기사)).toEqual({ source: plan.source, notHeld: false, secondPasses: [{ round: 1, date: "2027-06-11" }] });
    expect(planAnnouncementOf(plan, 궤도장비정비기능사)?.notHeld).toBe(true);
    expect(planAnnouncementOf(plan, 공고없는종목)).toBeNull();
  });
});

describe("스냅샷에 공고 회차 채우기", () => {
  it("API에 그해 회차가 없는 종목만 채우고 표시를 남긴다", () => {
    const snapshot = withAnnouncedPlan(snapshotWith({}), plan);
    expect(snapshot.schedules["2001"]["2027"]).toMatchObject({ fromPlan: true, rounds: [{ round: 1 }] });
    expect(snapshot.schedules["7002"]["2027"]).toEqual({ rounds: [], fromPlan: true, notHeld: true });
  });

  it("API에 회차가 들어온 종목은 API 값을 그대로 쓴다", () => {
    const apiRound = { year: 2027, round: 1, description: "API" } as ExamRound;
    const snapshot = withAnnouncedPlan(snapshotWith({ "2001": { "2027": { rounds: [apiRound] } } }), plan);
    expect(snapshot.schedules["2001"]["2027"]).toEqual({ rounds: [apiRound] });
  });

  it("상시 시험 종목과 공고에 없는 종목은 건드리지 않는다", () => {
    const snapshot = withAnnouncedPlan(snapshotWith({}), plan);
    expect(snapshot.schedules["7003"]).toBeUndefined();
    expect(snapshot.schedules["9999"]).toBeUndefined();
  });

  it("스냅샷에 없는 해의 공고는 쓰지 않는다", () => {
    const snapshot = withAnnouncedPlan({ ...snapshotWith({}), years: [2025, 2026] }, plan);
    expect(snapshot.schedules).toEqual({});
  });
});

describe("data/announced-plan.json", () => {
  const file = parseAnnouncedPlan(readFileSync(path.join(process.cwd(), "data", "announced-plan.json"), "utf8"));

  it("모든 날짜가 그해 안에 있고 접수 → 시험 → 발표 순서다", () => {
    for (const round of file.rounds) {
      const dates = [round.writtenReg?.start, round.writtenReg?.end, round.writtenExam?.start, round.writtenExam?.end, round.writtenPass, round.practicalExam.start, round.practicalExam.end, round.finalPass, round.finalPassSecond].filter((date): date is string => Boolean(date));
      expect(dates, `${round.grade} ${round.round}`).toEqual([...dates].sort());
      expect(dates.every((date) => date.startsWith(`${file.year}-`))).toBe(true);
      expect(round.practicalReg.start <= round.practicalReg.end && round.practicalReg.end < round.practicalExam.start).toBe(true);
    }
  });

  it("종목이 가리키는 회차는 모두 공고 표에 있다", () => {
    const gradeRounds = new Set(file.rounds.map((round) => round.round));
    for (const [jmCd, member] of Object.entries(file.members)) {
      for (const round of member.rounds) expect(gradeRounds.has(round), `${jmCd} ${member.name} ${round}`).toBe(true);
    }
  });
});
