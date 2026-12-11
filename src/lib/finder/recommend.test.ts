import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeProfessionalRounds, normalizeRounds, parseScheduleJson } from "../data/schedule";
import { recommend, stageNamesOf, timingMonthsOf } from "./recommend";

// 전기기사 2026: 1회 필기 접수 01.12~01.15·시험 01.30~, 2회 필기 접수 04.20~·시험 05.09~, 3회 필기 접수 07.20~·시험 08.07~
const electric = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const labor = normalizeProfessionalRounds(parseScheduleJson(readFixture("schd-2026-S-jm9500.json")).items);

describe("내 시험 일정 찾기", () => {
  it("준비를 마친 뒤 가장 먼저 보는 회차를 추천하고, 그다음 회차를 대안으로", () => {
    const { pick, alternatives, readyOn } = recommend(electric, "2026-01-02", { startStage: 0, timing: { kind: "asap" }, prepMonths: 3 });
    expect(readyOn).toBe("2026-04-02");
    expect(pick?.round.round).toBe(2);
    expect(pick?.stage.label).toBe("필기");
    expect(pick?.status).toEqual({ kind: "upcoming", daysUntil: 108 });
    expect(alternatives.map((alt) => alt.round.round)).toEqual([3]);
  });

  it("원하는 달이 준비 끝보다 늦으면 그 달부터", () => {
    const { pick } = recommend(electric, "2026-01-02", { startStage: 0, timing: { kind: "month", month: "2026-08" }, prepMonths: 1 });
    expect(pick?.round.round).toBe(3);
  });

  it("접수 중인 회차는 남은 날을 알려 준다 (마감 당일까지)", () => {
    const { pick } = recommend(electric, "2026-01-15", { startStage: 0, timing: { kind: "asap" }, prepMonths: 1 });
    expect(pick?.round.round).toBe(1);
    expect(pick?.status).toEqual({ kind: "open", daysLeft: 0 });
  });

  it("다음 단계만(실기) 보면 실기 접수·시험으로 고른다", () => {
    const { pick } = recommend(electric, "2026-03-01", { startStage: 1, timing: { kind: "asap" }, prepMonths: 1 });
    expect(pick?.stage.label).toBe("실기");
    expect(pick?.laterStages).toEqual([]);
  });

  it("맞는 회차가 없으면 추천 없이 남은 회차만", () => {
    const result = recommend(electric, "2026-07-01", { startStage: 0, timing: { kind: "asap" }, prepMonths: 6 });
    expect(result.pick).toBeNull();
    expect(result.alternatives.map((alt) => alt.round.round)).toEqual([3]);
  });

  it("시기로 고를 수 있는 달과 단계 이름", () => {
    expect(timingMonthsOf(electric, 0, "2026-01-02")).toEqual(["2026-01", "2026-05", "2026-08"]);
    expect(stageNamesOf(electric)).toEqual(["필기", "실기"]);
    expect(stageNamesOf(labor)).toEqual(["1차", "2차"]);
  });
});
