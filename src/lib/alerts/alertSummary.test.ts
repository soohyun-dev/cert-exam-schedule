import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { stagesOf } from "../schedule/stages";
import { alertSummaryOf } from "./alertSummary";

// 전기기사 2026 제1회: 필기 접수 01.12~01.15 → 필기 01.30~ → … → 최종 발표
const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const first = rounds.find((round) => round.year === 2026 && round.round === 1)!;
const stages = stagesOf(first);
const lastOf = (dates: (string | null | undefined)[]) => dates.filter((date): date is string => Boolean(date)).sort().at(-1)!;
const lastRegistrationStart = lastOf(stages.flatMap((stage) => stage.registrations.map((registration) => registration.period.start)));
const lastPass = lastOf(stages.map((stage) => stage.pass));

describe("알림 카드 안내 문구", () => {
  it("접수 전이면 접수 시작·마감, 시험 전날, 발표", () => {
    expect(alertSummaryOf(first, "2026-01-05")).toBe("원서접수 시작·마감, 시험 전날, 합격발표 날 아침에 알려 드려요.");
  });

  it("마지막 접수가 시작된 뒤엔 마감 알림만 남는다", () => {
    expect(alertSummaryOf(first, lastRegistrationStart)).toMatch(/^원서접수 마감, /);
  });

  it("마지막 발표만 남으면 발표만 말한다", () => {
    expect(alertSummaryOf(first, lastPass)).toBe("합격발표 날 아침에 알려 드려요.");
  });
});
