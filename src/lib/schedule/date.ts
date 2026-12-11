import type { IsoDate } from "../data/types";

export const TIME_ZONE = "Asia/Seoul";

const ymdFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 주어진 순간의 서울 기준 날짜 'YYYY-MM-DD' */
export function toSeoulDate(instant: Date): IsoDate {
  return ymdFormatter.format(instant);
}

export function seoulYear(instant: Date): number {
  return Number(toSeoulDate(instant).slice(0, 4));
}

function toUtcMs(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** to - from (일). 둘 다 달력 날짜라 시차·서머타임 영향이 없다. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / 86_400_000);
}

/** D-day 표기: 0 → "D-DAY", 3일 남음 → "D-3", 지남 → "D+2" */
export function formatDday(days: number): string {
  if (days === 0) return "D-DAY";
  return days > 0 ? `D-${days}` : `D+${-days}`;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** '2026-01-12' → '1.12(월)' */
export function formatShortDate(date: IsoDate): string {
  const [, m, d] = date.split("-").map(Number);
  const wd = WEEKDAYS[new Date(toUtcMs(date)).getUTCDay()];
  return `${m}.${d}(${wd})`;
}

/** '1.13(화)~1.16(금)', 하루면 '2.7(토)' */
export function formatShortPeriod({ start, end }: { start: IsoDate; end: IsoDate }): string {
  return start === end ? formatShortDate(start) : `${formatShortDate(start)}~${formatShortDate(end)}`;
}

/** 날짜가 속한 달의 첫날·마지막 날 */
export function monthRangeOf(date: IsoDate): { start: IsoDate; end: IsoDate } {
  const [y, m] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const month = String(m).padStart(2, "0");
  return { start: `${y}-${month}-01`, end: `${y}-${month}-${String(lastDay).padStart(2, "0")}` };
}

/** 날짜에 일수를 더한다 */
/** 시각이 오늘로부터 며칠 전인지: "오늘" / "어제" / "N일 전" */
export function relativeDayLabel(instant: string, today: IsoDate): string {
  const days = daysBetween(toSeoulDate(new Date(instant)), today);
  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  return `${days}일 전`;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 일요일 = 0 … 토요일 = 6 */
const SUNDAY = 0;
const DAYS_IN_WEEK = 7;

/** 이번 주 마지막 날(일요일). 한국 달력 관습대로 월요일에 시작해 일요일에 끝나는 주 */
export function endOfWeek(date: IsoDate): IsoDate {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, (SUNDAY - weekday + DAYS_IN_WEEK) % DAYS_IN_WEEK);
}
