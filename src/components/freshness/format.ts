const SEOUL_MONTH_DAY_TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** 예: "12월 9일 오전 4:02" (한국시간) */
export function formatSeoulMonthDayTime(instant: string): string {
  return SEOUL_MONTH_DAY_TIME.format(new Date(instant));
}
