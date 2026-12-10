import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { Qualification } from "../data/types";
import { roundsOfEvents, selectableRounds, stagesOfEvents, toCalendarEvents } from "./events";
import { eventsInScope, feedCalendarNameOf, feedFileNameOf, feedPathOf, roundFeedScopes } from "./feeds";
import { googleCalendarUrl } from "./google";
import { buildIcs, escapeText, filterIcsEvents, foldLine } from "./ics";

const ELECTRICAL: Qualification = { jmCd: "1150", name: "전기기사", slug: "전기기사", grade: "기사", field: "", subField: "" };
const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const events = toCalendarEvents(ELECTRICAL, rounds, { pageUrl: "https://example.com/exam/전기기사" });
const GENERATED_AT = "2026-12-08T11:57:20.658Z";

describe("toCalendarEvents", () => {
  it("회차마다 접수·추가접수·시험·발표 7건 (전기기사 3회 → 21건)", () => {
    expect(events).toHaveLength(21);
  });

  it("제목·기간·고정 UID", () => {
    expect(events[0]).toMatchObject({
      uid: "1150-2026-1-written-reg@cert-exam-schedule",
      title: "[전기기사] 2026년 제1회 필기 원서접수",
      start: "2026-01-12",
      end: "2026-01-15",
    });
  });

  it("발표일은 하루짜리", () => {
    const pass = events.find((e) => e.uid.startsWith("1150-2026-1-final-pass"))!;
    expect(pass).toMatchObject({ start: "2026-06-05", end: "2026-06-05" });
  });

  it("설명에 참고용 안내와 페이지 링크", () => {
    expect(events[0].description).toContain("큐넷 공고 기준, 참고용");
    expect(events[0].description).toContain("https://example.com/exam/전기기사");
  });
});

describe("회차·단계", () => {
  it("일정마다 회차 키와 단계", () => {
    expect(events[0]).toMatchObject({ roundKey: "2026-1", stage: "필기" });
    expect(events.find((e) => e.uid.includes("final-pass"))).toMatchObject({ stage: "실기" });
  });

  it("stagesOfEvents: 나오는 순서대로 단계", () => {
    expect(stagesOfEvents(events)).toEqual(["필기", "실기"]);
  });

  it("selectableRounds: 끝나지 않은 일정이 있는 회차만", () => {
    const rounds = roundsOfEvents(events);
    expect(rounds.map((r) => r.label)).toEqual(["2026년 제1회", "2026년 제2회", "2026년 제3회"]);
    expect(rounds[0]).toMatchObject({ stages: ["필기", "실기"], lastDate: "2026-06-05" });
    expect(selectableRounds(rounds, "2026-06-06").map((r) => r.key)).toEqual(["2026-2", "2026-3"]);
    expect(selectableRounds(rounds, "2026-12-12")).toEqual([]);
  });
});

describe("filterIcsEvents", () => {
  const ics = buildIcs(events, { name: "전기기사 시험일정", generatedAt: GENERATED_AT });
  const veventsOf = (document: string) => document.split("BEGIN:VEVENT").length - 1;

  it("고른 회차·단계의 일정만 남기고 캘린더 이름을 바꾼다", () => {
    const filtered = filterIcsEvents(ics, ({ roundKey, stage }) => roundKey === "2026-2" && stage === "필기", "전기기사 2회 필기");
    const unfolded = filtered.replace(/\r\n /g, "");
    expect(veventsOf(filtered)).toBe(4); // 접수·추가접수·시험·발표
    expect(unfolded).toContain("X-WR-CALNAME:전기기사 2회 필기\r\n");
    expect(unfolded).not.toContain("제1회");
    expect(unfolded).not.toContain("실기");
  });

  it("결과도 올바른 iCalendar 문서 (CRLF, 75옥텟 접기, VCALENDAR로 끝남)", () => {
    const filtered = filterIcsEvents(ics, () => true, "전체");
    expect(veventsOf(filtered)).toBe(events.length);
    expect(filtered.endsWith("END:VCALENDAR\r\n")).toBe(true);
    const encoder = new TextEncoder();
    for (const line of filtered.split("\r\n")) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
  });

  it("아무것도 고르지 않으면 일정 없는 캘린더", () => {
    expect(veventsOf(filterIcsEvents(ics, () => false, "없음"))).toBe(0);
  });
});

describe("buildIcs", () => {
  const ics = buildIcs(events, { name: "전기기사 시험일정", generatedAt: GENERATED_AT });
  const unfolded = ics.replace(/\r\n /g, "");

  it("CRLF 줄바꿈과 VCALENDAR 틀", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("종일 일정: DTEND는 마지막 날 다음 날", () => {
    expect(unfolded).toContain("DTSTART;VALUE=DATE:20260112\r\nDTEND;VALUE=DATE:20260116");
  });

  it("같은 데이터면 같은 파일 (DTSTAMP = 데이터 갱신 시각)", () => {
    expect(unfolded).toContain("DTSTAMP:20261208T115720Z");
    expect(buildIcs(events, { name: "전기기사 시험일정", generatedAt: GENERATED_AT })).toBe(ics);
  });

  it("이벤트 수만큼 VEVENT", () => {
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(21);
  });

  it("모든 줄이 75옥텟 이하", () => {
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
  });

  it("알림: 접수는 시작 전날 9시·마감일 9시, 발표는 당일 9시", () => {
    const registration = unfolded.split("BEGIN:VEVENT")[1];
    expect(registration).toContain("BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT15H\r\nDESCRIPTION:내일 전기기사 필기 원서접수 시작\r\nEND:VALARM");
    expect(registration).toContain("TRIGGER;RELATED=END:-PT15H\r\nDESCRIPTION:오늘 전기기사 필기 원서접수 마감");
    expect(unfolded).toContain("TRIGGER:PT9H\r\nDESCRIPTION:오늘 전기기사 최종 합격발표");
  });

  it("구독 앱에 하루 1번 갱신을 알린다", () => {
    expect(ics).toContain("REFRESH-INTERVAL;VALUE=DURATION:P1D");
  });
});

describe("escapeText / foldLine", () => {
  it("특수문자 이스케이프", () => {
    expect(escapeText("a,b;c\\d\ne")).toBe("a\\,b\;c\\\\d\\ne");
  });

  it("한글을 바이트 중간에서 자르지 않고 접는다", () => {
    const folded = foldLine(`SUMMARY:${"가".repeat(40)}`);
    const parts = folded.split("\r\n ");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join("")).toBe(`SUMMARY:${"가".repeat(40)}`);
    const octets = parts.map((part) => new TextEncoder().encode(part).length);
    expect(octets[0]).toBeLessThanOrEqual(75);
    // 이어지는 줄은 앞의 공백 1옥텟을 빼고 74옥텟 이하
    for (const size of octets.slice(1)) expect(size).toBeLessThanOrEqual(74);
  });

  it("짧은 줄은 그대로", () => {
    expect(foldLine("VERSION:2.0")).toBe("VERSION:2.0");
  });
});

describe("googleCalendarUrl", () => {
  it("종일 일정 링크 (종료일 배타적)", () => {
    const url = new URL(googleCalendarUrl(events[0]));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("[전기기사] 2026년 제1회 필기 원서접수");
    expect(url.searchParams.get("dates")).toBe("20260112/20260116");
    expect(url.searchParams.get("ctz")).toBe("Asia/Seoul");
  });
});

describe("외부 파서 호환 (ical.js, Mozilla)", () => {
  it("생성한 .ics를 파싱하면 일정·날짜·한글 제목이 그대로 나온다", async () => {
    const { default: ICAL } = await import("ical.js");
    const ics = buildIcs(events, { name: "전기기사 시험일정", generatedAt: GENERATED_AT });

    const calendar = new ICAL.Component(ICAL.parse(ics));
    const vevents = calendar.getAllSubcomponents("vevent").map((c) => new ICAL.Event(c));

    expect(vevents).toHaveLength(21);
    expect(vevents[0].summary).toBe("[전기기사] 2026년 제1회 필기 원서접수");
    expect(vevents[0].startDate.toString()).toBe("2026-01-12");
    expect(vevents[0].endDate.toString()).toBe("2026-01-16");
    expect(vevents[0].startDate.isDate).toBe(true);
    expect(vevents[0].description).toContain("큐넷 공고 기준, 참고용");
  });
});

describe("구독 범위 피드", () => {
  it("feedPathOf: 전체 → 단계만 → 회차(+단계)", () => {
    expect(feedPathOf("전기기사", { roundKey: null, stage: null })).toBe(`/api/ics/${encodeURIComponent("전기기사")}`);
    expect(feedPathOf("전기기사", { roundKey: null, stage: "필기" })).toBe(`/api/ics-stage/${encodeURIComponent("전기기사")}/${encodeURIComponent("필기")}`);
    expect(feedPathOf("전기기사", { roundKey: "2026-2", stage: "실기" })).toBe(`/api/ics-round/${encodeURIComponent("전기기사")}/2026-2/${encodeURIComponent("실기")}`);
    expect(feedPathOf("전기기사", { roundKey: "2026-2", stage: null })).toBe(`/api/ics-round/${encodeURIComponent("전기기사")}/2026-2/${encodeURIComponent("전체")}`);
  });

  it("파일·캘린더 이름에 범위를 적는다", () => {
    expect(feedFileNameOf("전기기사", { roundKey: "2026-2", stage: "실기" })).toBe("전기기사-2026년 제2회-실기-시험일정.ics");
    expect(feedFileNameOf("전기기사", { roundKey: null, stage: null })).toBe("전기기사-시험일정.ics");
    expect(feedCalendarNameOf("전기기사", { roundKey: "2026-2", stage: null })).toBe("전기기사 2026년 제2회 일정");
    expect(feedCalendarNameOf("전기기사", { roundKey: null, stage: null })).toBe("전기기사 시험일정");
  });

  it("eventsInScope: 고른 회차·단계만", () => {
    const picked = eventsInScope(events, { roundKey: "2026-2", stage: "실기" });
    expect(picked.length).toBeGreaterThan(0);
    expect(picked.every((e) => e.roundKey === "2026-2" && e.stage === "실기")).toBe(true);
    expect(eventsInScope(events, { roundKey: null, stage: null })).toHaveLength(21);
  });

  it("roundFeedScopes: 회차마다 전체 + 단계별, 회차가 하나면 만들지 않는다", () => {
    const scopes = roundFeedScopes(events);
    expect(scopes).toHaveLength(9);
    expect(scopes.slice(0, 3)).toEqual([
      { roundKey: "2026-1", stage: "전체" },
      { roundKey: "2026-1", stage: "필기" },
      { roundKey: "2026-1", stage: "실기" },
    ]);
    expect(roundFeedScopes(events.filter((e) => e.roundKey === "2026-1"))).toEqual([]);
  });
});

