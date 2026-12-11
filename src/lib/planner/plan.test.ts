import { describe, expect, it } from "vitest";
import { normalizeRounds, parseScheduleJson } from "@/lib/data/schedule";
import { readFixture } from "@/test/fixtures";
import { estimatedTargets, parsePlans, roundKeyOf, selectableRounds, setTargetRound, targetRounds, toggleCheck, upcomingMilestones, weeksLeftText } from "./plan";

// 전기기사 2026: 1회 필기 원서접수 01.12~01.15, 필기시험 01.30~
const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const first = rounds.find((round) => round.round === 1)!;

describe("나의 시험 플래너", () => {
  it("가까운 할 일: 접수 마감 → 필기시험 → 필기 합격발표", () => {
    const upcoming = upcomingMilestones(first, "2026-01-13");
    expect(upcoming.map((m) => m.label)).toEqual(["필기 접수 마감", "필기시험", "필기 합격발표"]);
    expect(upcoming[0].days).toBe(2);
  });

  it("접수 마감 당일은 D-DAY로 남고, 다음 날엔 빠진다", () => {
    expect(upcomingMilestones(first, "2026-01-15")[0]).toMatchObject({ label: "필기 접수 마감", days: 0 });
    expect(upcomingMilestones(first, "2026-01-16")[0].label).toBe("필기시험");
  });

  it("끝난 회차는 목표로 고를 수 없다", () => {
    expect(selectableRounds(rounds, "2026-01-13")).toContain(first);
    expect(selectableRounds(rounds, "2027-01-01")).toEqual([]);
  });

  it("시험이 다 끝나고 발표만 남은 회차는 목표에서 빠진다 (마지막 시험 당일까지는 고를 수 있음)", () => {
    const third = rounds.find((round) => round.round === 3)!;
    const lastExam = third.practicalExam!.end;
    expect(targetRounds(rounds, lastExam)).toContain(third);
    const dayAfter = `${lastExam.slice(0, 8)}${String(Number(lastExam.slice(8)) + 1).padStart(2, "0")}`;
    expect(targetRounds(rounds, dayAfter)).not.toContain(third);
  });

  it("고를 회차가 없으면 내년 같은 회차를 예상으로 (실제 회차와 같은 키)", () => {
    const estimates = estimatedTargets(rounds, "2026-12-11");
    expect(estimates.map((estimate) => estimate.key)).toEqual(["2027-1", "2027-2", "2027-3"]);
    expect(estimates[0].lines[0].label).toBe("필기 접수");
    expect(estimatedTargets(rounds, "2026-01-13")).toEqual([]);
  });

  it("회차를 바꾸면 체크리스트는 새로 시작", () => {
    const key = roundKeyOf(first);
    let plans = setTargetRound({}, "전기기사", key);
    plans = toggleCheck(plans, "전기기사", "registered");
    expect(plans["전기기사"]).toEqual({ roundKey: key, checks: ["registered"] });
    expect(setTargetRound(plans, "전기기사", key)).toBe(plans);
    expect(setTargetRound(plans, "전기기사", "2026-2")["전기기사"].checks).toEqual([]);
  });

  it("손상된 저장값은 버린다", () => {
    expect(parsePlans("{oops")).toEqual({});
    expect(parsePlans(JSON.stringify({ a: { roundKey: "2026-1", checks: ["registered"] }, b: { roundKey: 1 }, c: { roundKey: "x", checks: ["hack"] } }))).toEqual({
      a: { roundKey: "2026-1", checks: ["registered"] },
    });
  });

  it("남은 주는 7일부터", () => {
    expect(weeksLeftText(6)).toBeNull();
    expect(weeksLeftText(17)).toBe("약 2주");
  });
});
