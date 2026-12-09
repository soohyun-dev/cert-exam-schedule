import type { IsoDate } from "../data/types";
import { addDays } from "../schedule/date";
import type { CalendarAlarm, CalendarEvent } from "./events";

/** RFC 5545: 한 줄은 75옥텟을 넘지 않게 접는다 */
const MAX_LINE_OCTETS = 75;
const CRLF = "\r\n";
const PRODUCT_ID = "-//cert-exam-schedule//KR";
/**
 * 일정마다 회차·단계를 적는 사용자 정의 속성(RFC 5545의 X- 속성, 캘린더 앱은 무시한다).
 * 브라우저에서 구독 피드를 받아 원하는 회차·단계만 남길 때 읽는다.
 */
const ROUND_PROPERTY = "X-EXAMMOA-ROUND";
const STAGE_PROPERTY = "X-EXAMMOA-STAGE";

export interface CalendarOptions {
  name: string;
  description?: string;
  /** DTSTAMP로 쓸 시각. 데이터 갱신 시각을 넣으면 같은 데이터에서 같은 파일이 나온다 */
  generatedAt: string;
}

/** iCalendar(.ics) 문서 생성. 모든 일정은 종일 일정 */
export function buildIcs(events: CalendarEvent[], options: CalendarOptions): string {
  const stamp = toUtcStamp(options.generatedAt);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODUCT_ID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(options.name)}`,
    ...(options.description ? [`X-WR-CALDESC:${escapeText(options.description)}`] : []),
    "X-WR-TIMEZONE:Asia/Seoul",
    // 구독 앱에 하루 1번 새로 받아 가라고 알린다
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    "X-PUBLISHED-TTL:P1D",
    ...events.flatMap((event) => eventLines(event, stamp)),
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join(CRLF) + CRLF;
}

function eventLines(event: CalendarEvent, stamp: string): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${toIcsDate(event.start)}`,
    // 종일 일정의 DTEND는 다음 날(배타적)
    `DTEND;VALUE=DATE:${toIcsDate(addDays(event.end, 1))}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    "TRANSP:TRANSPARENT",
    `${ROUND_PROPERTY}:${event.roundKey}`,
    `${STAGE_PROPERTY}:${escapeText(event.stage)}`,
    ...event.alarms.flatMap(alarmLines),
    "END:VEVENT",
  ];
}

function alarmLines(alarm: CalendarAlarm): string[] {
  const related = alarm.related === "END" ? ";RELATED=END" : "";
  return ["BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER${related}:${alarm.trigger}`, `DESCRIPTION:${escapeText(alarm.message)}`, "END:VALARM"];
}

/** '2026-01-12' → '20260112' */
export function toIcsDate(date: IsoDate): string {
  return date.replaceAll("-", "");
}

/** ISO 시각 → '20261208T115720Z' */
function toUtcStamp(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** TEXT 값 이스케이프: 역슬래시, 세미콜론, 쉼표, 줄바꿈 */
export function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** 75옥텟(UTF-8 바이트) 단위로 접는다. 한글이 바이트 중간에서 잘리지 않게 글자 단위로 센다 */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let currentOctets = 0;
  for (const char of line) {
    const octets = encoder.encode(char).length;
    // 이어지는 줄은 맨 앞 공백 1옥텟을 포함해 75옥텟
    const limit = parts.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    if (currentOctets + octets > limit) {
      parts.push(current);
      current = "";
      currentOctets = 0;
    }
    current += char;
    currentOctets += octets;
  }
  parts.push(current);
  return parts.join(`${CRLF} `);
}

/** 내려받는 .ics 파일 이름. 링크의 download 속성과 응답 헤더가 같은 이름을 쓴다 */
export function calendarFileName(qualificationName: string): string {
  return `${qualificationName}-시험일정.ics`;
}

export interface IcsEventMeta {
  roundKey: string;
  stage: string;
}

/**
 * buildIcs로 만든 문서에서 조건에 맞는 일정만 남기고 캘린더 이름을 바꾼다.
 * 구독 피드를 브라우저에서 받아 "원하는 회차·단계만" 파일로 만들 때 쓴다.
 */
export function filterIcsEvents(ics: string, keep: (meta: IcsEventMeta) => boolean, calendarName: string): string {
  const unfolded = ics.replace(/\r\n[ \t]/g, "");
  const [head, ...rest] = unfolded.split("BEGIN:VEVENT\r\n");
  const blocks = rest.map((block) => block.replace(/END:VCALENDAR\r\n$/, ""));
  const kept = blocks.filter((block) => keep({ roundKey: propertyOf(block, ROUND_PROPERTY), stage: propertyOf(block, STAGE_PROPERTY) }));
  const renamedHead = head.replace(/^X-WR-CALNAME:[^\r\n]*/m, `X-WR-CALNAME:${escapeText(calendarName)}`);
  const document = [renamedHead, ...kept.map((block) => `BEGIN:VEVENT\r\n${block}`), "END:VCALENDAR\r\n"].join("");
  return document
    .split(CRLF)
    .map((line) => (line ? foldLine(line) : line))
    .join(CRLF);
}

function propertyOf(block: string, name: string): string {
  const match = block.match(new RegExp(`^${name}:([^\\r\\n]*)`, "m"));
  return match ? match[1].replace(/\\([,;\\])/g, "$1") : "";
}
