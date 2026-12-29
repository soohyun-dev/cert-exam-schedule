import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseProfessionalPlan, professionalAnnouncementOf, professionalPlanRoundsOf, withProfessionalPlan, type ProfessionalPlan } from "./professionalPlan";
import { getEntry, parseSnapshot, type Snapshot } from "./snapshot";

const day = (date: string) => ({ start: date, end: date });

const plan: ProfessionalPlan = {
  year: 2027,
  source: { title: "2027년도 국가전문자격시험 시행일정 사전 재공고", notice: "공고 제2026-192호", announcedOn: "2026-12-08", caveat: "바뀔 수 있어요" },
  plans: {
    세무사: {
      round: 64,
      stages: [
        { label: "1차", reg: { start: "2027-03-22", end: "2027-03-26" }, exam: day("2027-04-24"), pass: "2027-05-26" },
        { label: "2차", reg: { start: "2027-06-14", end: "2027-06-18" }, exam: day("2027-07-24"), pass: "2027-11-17" },
      ],
    },
  },
  members: {
    "9641": { name: "세무사", plan: "세무사" },
    "9657": { name: "소방안전교육사", notHeld: true },
  },
};

function snapshotOf(schedules: Snapshot["schedules"] = {}): Snapshot {
  return {
    version: 1,
    refreshedAt: "2026-12-29T00:00:00.000Z",
    years: [2026, 2027],
    yearDigests: {},
    qualifications: [
      { jmCd: "9641", name: "세무사", slug: "세무사", grade: "전문자격", field: "", subField: "" },
      { jmCd: "9657", name: "소방안전교육사", slug: "소방안전교육사", grade: "전문자격", field: "", subField: "" },
      { jmCd: "9500", name: "공인노무사", slug: "공인노무사", grade: "전문자격", field: "", subField: "" },
    ],
    schedules,
  };
}

describe("국가전문자격 공고 회차", () => {
  it("시험일정 API의 국가전문자격 회차와 같은 모양 (단계 + 1·2단계를 필기/실기 필드에도)", () => {
    const [round] = professionalPlanRoundsOf(plan, "9641");
    expect(round).toMatchObject({
      year: 2027,
      round: 64,
      description: "전문자격 (2027년도 64회)",
      writtenReg: { start: "2027-03-22", end: "2027-03-26" },
      writtenPass: "2027-05-26",
      practicalExam: day("2027-07-24"),
      finalPass: "2027-11-17",
    });
    expect(round.stages?.map((s) => s.label)).toEqual(["1차", "2차"]);
  });

  it("안내에는 출처와 미시행 여부", () => {
    expect(professionalAnnouncementOf(plan, { jmCd: "9657" })).toMatchObject({ notHeld: true, secondPasses: [] });
    expect(professionalAnnouncementOf(plan, { jmCd: "9500" })).toBeNull();
  });
});

describe("스냅샷에 국가전문자격 공고 회차 채우기", () => {
  it("API에 그해 회차가 없는 종목만 채우고, 미시행은 표시만 남긴다", () => {
    const snapshot = withProfessionalPlan(snapshotOf(), plan);
    expect(getEntry(snapshot, "9641", 2027)).toMatchObject({ fromPlan: true, rounds: [{ round: 64 }] });
    expect(getEntry(snapshot, "9657", 2027)).toEqual({ rounds: [], fromPlan: true, notHeld: true });
    expect(getEntry(snapshot, "9500", 2027)).toBeUndefined();
  });

  it("API에 회차가 들어온 종목은 API 값을 그대로 쓴다", () => {
    const api = professionalPlanRoundsOf(plan, "9641").map((round) => ({ ...round, description: "API" }));
    const snapshot = withProfessionalPlan(snapshotOf({ "9641": { "2027": { rounds: api } } }), plan);
    expect(getEntry(snapshot, "9641", 2027)).toEqual({ rounds: api });
  });
});

describe("data/announced-plan-professional.json", () => {
  const file = parseProfessionalPlan(readFileSync(path.join(process.cwd(), "data", "announced-plan-professional.json"), "utf8"));
  const snapshot = parseSnapshot(readFileSync(path.join(process.cwd(), "data", "snapshot.json"), "utf8"));

  it("단계마다 접수 → 시험 → 발표 순서이고, 단계도 시험일 순이다", () => {
    for (const [key, { stages }] of Object.entries(file.plans)) {
      for (const { reg, exam, pass } of stages) {
        expect(reg && exam && pass, key).toBeTruthy();
        expect(reg!.start <= reg!.end && reg!.end < exam!.start && exam!.start <= exam!.end && exam!.end < pass!, key).toBe(true);
      }
      const starts = stages.map((s) => s.exam!.start);
      expect([...starts].sort(), key).toEqual(starts);
    }
  });

  it("종목은 모두 사이트에 있고 이름이 맞으며, 가리키는 일정이 공고 파일에 있다", () => {
    for (const [jmCd, member] of Object.entries(file.members)) {
      expect(snapshot.qualifications.find((q) => q.jmCd === jmCd)?.name, jmCd).toBe(member.name);
      expect(member.notHeld === true || (member.plan !== undefined && file.plans[member.plan] !== undefined), jmCd).toBe(true);
    }
  });

  it("API에 이미 들어온 그해 회차와 공고 날짜가 같다 (옮겨 적은 방식 확인)", () => {
    for (const [jmCd, member] of Object.entries(file.members)) {
      const api = getEntry(snapshot, jmCd, file.year)?.rounds[0];
      if (!api || !member.plan) continue;
      const mine = file.plans[member.plan];
      expect(api.round, jmCd).toBe(mine.round);
      expect(api.stages?.map(({ reg, exam, pass }) => ({ reg, exam, pass })), jmCd).toEqual(mine.stages.map(({ reg, exam, pass }) => ({ reg, exam, pass })));
    }
  });
});
