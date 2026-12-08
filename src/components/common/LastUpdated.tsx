const SEOUL_DATE_TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** 데이터를 마지막으로 받아 온 시각 */
export function LastUpdated({ at }: { at: string }) {
  return (
    <p className="text-xs text-zinc-500 dark:text-zinc-400">
      마지막 갱신: <time dateTime={at}>{SEOUL_DATE_TIME.format(new Date(at))}</time> (한국시간) · 매일 변경 여부 확인
    </p>
  );
}
