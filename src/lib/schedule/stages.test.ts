import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { toCalendarEvents } from "../calendar/events";
import { normalizeProfessionalRounds, normalizeRounds, parseScheduleJson } from "../data/schedule";
import { roundSteps } from "./progress";
import { examLabelOf, stagesOf } from "./stages";
import { getRoundStatus, roundEvents, statusLabel } from "./status";
import { examWindows, registrationWindows, resultWindows } from "./windows";

const [labor] = normalizeProfessionalRounds(parseScheduleJson(readFixture("schd-2026-S-jm9500.json")).items);
const [electric] = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("stagesOf", () => {
  it("국가기술자격은 필기·실기 두 단계, 예전 이름 그대로", () => {
    expect(stagesOf(electric).map((s) => [s.label, s.examLabel, s.passLabel])).toEqual([
      ["필기", "필기시험", "필기 합격발표"],
      ["실기", "실기시험", "최종 합격발표"],
    ]);
  });

  it("국가전문자격은 단계 이름으로, 마지막 발표는 최종 합격발표", () => {
    expect(stagesOf(labor).map((s) => [s.label, s.examLabel, s.passLabel])).toEqual([
      ["1차", "1차 시험", "1차 합격발표"],
      ["2차", "2차 시험", "2차 합격발표"],
      ["3차", "3차 시험", "최종 합격발표"],
    ]);
  });

  it("examLabelOf", () => {
    expect(examLabelOf("면접")).toBe("면접시험");
    expect(examLabelOf("2차")).toBe("2차 시험");
  });
});

describe("국가전문자격 일정 계산 (공인노무사 2026 제35회)", () => {
  it("접수·시험·발표 창", () => {
    expect(registrationWindows(labor).map((w) => w.kind)).toEqual(["1차 원서접수", "2차 원서접수", "3차 원서접수"]);
    expect(examWindows(labor).map((w) => w.kind)).toEqual(["1차 시험", "2차 시험", "3차 시험"]);
    expect(resultWindows(labor).at(-1)).toEqual({
      kind: "최종 합격발표",
      period: { start: "2026-12-09", end: "2026-12-09" },
    });
  });

  it("상태 배지는 단계 이름으로", () => {
    expect(statusLabel(getRoundStatus(labor, "2026-04-01"))).toBe("1차 접수 중");
    expect(statusLabel(getRoundStatus(labor, "2026-06-01"))).toBe("2차 접수 예정");
  });

  it("3단계까지 다음 일정에 들어간다", () => {
    expect(roundEvents(labor).map((e) => e.label)).toContain("3차 시험 시작");
  });

  it("진행 단계", () => {
    expect(roundSteps(labor, "2026-09-01").map((s) => `${s.label}:${s.state}`)).toEqual([
      "1차 접수:done",
      "1차 시험:done",
      "1차 발표:done",
      "2차 접수:done",
      "2차 시험:done",
      "2차 발표:next",
      "3차 접수:done",
      "3차 시험:upcoming",
      "최종 발표:upcoming",
    ]);
  });

  it("캘린더 일정 ID는 단계 번호로 (국가기술자격 ID와 겹치지 않게)", () => {
    const events = toCalendarEvents({ jmCd: "9500", name: "공인노무사" }, [labor], { pageUrl: "https://example.com" });
    expect(events[0]).toMatchObject({
      uid: "9500-2026-35-stage1-reg@cert-exam-schedule",
      title: "[공인노무사] 2026년 제35회 1차 원서접수 시작",
    });
  });
});
