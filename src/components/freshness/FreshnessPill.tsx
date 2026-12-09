"use client";

import { relativeDayLabel } from "@/lib/schedule/date";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { formatSeoulMonthDayTime } from "./format";

/**
 * "● 12월 9일 오전 4:02 확인 · 오늘". 몇 일 전인지는 현재 날짜가 필요해 브라우저에서 붙인다
 * (정적 페이지라 서버에서 계산하면 날짜가 지나도 "오늘"로 남는다).
 */
export function FreshnessPill({ checkedAt }: { checkedAt: string }) {
  const today = useSeoulToday();
  return (
    <p className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1 pr-3 pl-2.5 text-xs font-medium text-sub shadow-[0_0_0_1px_var(--color-line)]">
      <span className="live-dot" aria-hidden />
      <span>
        <time dateTime={checkedAt}>{formatSeoulMonthDayTime(checkedAt)}</time> 확인
        {/* 날짜를 알기 전에도 폭을 잡아 둬 배지 크기가 바뀌지 않게 */}
        <span className="ml-1 inline-block min-w-[3.2em]">{today && `· ${relativeDayLabel(checkedAt, today)}`}</span>
      </span>
    </p>
  );
}
