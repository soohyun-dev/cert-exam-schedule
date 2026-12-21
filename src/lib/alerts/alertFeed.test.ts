import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { toCalendarEvents } from "../calendar/events";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { alertItemsOf } from "./alertFeed";

// 전기기사 2026: 1회 필기 원서접수 01.12~01.15, 필기시험 01.30~
const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const events = toCalendarEvents({ jmCd: "1150", name: "전기기사" }, rounds, { pageUrl: "https://example.com/exam/전기기사" });

describe("앱 알림 목록", () => {
  it("접수는 시작 전날·마감 당일, 시험은 전날 (캘린더 알림과 같은 날)", () => {
    const items = alertItemsOf(events, "2026-01-01").filter((item) => item.roundKey === "2026-1");
    const dated = items.map(({ date, message }) => `${date} ${message}`);
    expect(dated.slice(0, 2)).toEqual(["2026-01-11 내일 전기기사 필기 원서접수 시작", "2026-01-15 오늘 전기기사 필기 원서접수 마감"]);
    expect(dated).toContain("2026-01-29 내일 전기기사 필기시험 시작");
  });

  it("기준일 전 알림은 뺀다", () => {
    expect(alertItemsOf(events, "2026-01-12").every((item) => item.date >= "2026-01-12")).toBe(true);
  });

  it("알림 키는 겹치지 않는다", () => {
    const keys = alertItemsOf(events, "2026-01-01").map((item) => item.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
