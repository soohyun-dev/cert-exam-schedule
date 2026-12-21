import { addDays } from "../schedule/date";
import type { CalendarEvent } from "./events";
import { toIcsDate } from "./ics";

export const GOOGLE_CALENDAR_TEMPLATE_URL = "https://calendar.google.com/calendar/render";

/** 구글 캘린더 '일정 추가' 화면 링크 (종일 일정, 종료일은 배타적) */
export function googleCalendarUrl(event: Pick<CalendarEvent, "title" | "start" | "end" | "description">): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${toIcsDate(event.start)}/${toIcsDate(addDays(event.end, 1))}`,
    details: event.description,
    ctz: "Asia/Seoul",
  });
  return `${GOOGLE_CALENDAR_TEMPLATE_URL}?${params}`;
}
