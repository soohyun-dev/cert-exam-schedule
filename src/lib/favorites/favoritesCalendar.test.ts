import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { buildFavoritesIcs, favoritesCalendarEvents } from "./favoritesCalendar";
import { lookupOf } from "./useFavoriteSchedules";

const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const lookup = lookupOf({ rounds, bySlug: { 전기기사: { jmCd: "1150", rounds: rounds.map((_, i) => i) } } });
const favorites = [
  { slug: "전기기사", name: "전기기사" },
  { slug: "없는종목", name: "없는종목" },
];

describe("내 종목 캘린더", () => {
  it("즐겨찾기 종목의 일정만, 종목별 구독 피드와 같은 일정 ID로", () => {
    const events = favoritesCalendarEvents(favorites, lookup, "https://example.com");
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((e) => e.title.startsWith("[전기기사]"))).toBe(true);
    expect(events[0].uid).toMatch(/^1150-2026-1-/);
    expect(events[0].description).toContain(`https://example.com/exam/${encodeURIComponent("전기기사")}`);
  });

  it("ics 문서로 만든다", () => {
    const ics = buildFavoritesIcs(favorites, lookup, "https://example.com", "2026-12-09T00:00:00.000Z");
    expect(ics).toContain("X-WR-CALNAME:내 종목 시험일정");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(favoritesCalendarEvents(favorites, lookup, "https://example.com").length);
  });
});
