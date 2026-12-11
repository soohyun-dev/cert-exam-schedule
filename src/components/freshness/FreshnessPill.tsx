"use client";

import { useState } from "react";
import { relativeDayLabel } from "@/lib/schedule/date";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { formatSeoulMonthDayTime } from "./format";

/** 표시 방식(inline-flex/hidden)은 쓰는 곳에서 붙인다 (hidden과 같이 쓰면 충돌) */
const PILL =
  "items-center gap-2 rounded-full bg-white/80 py-1 pr-3 pl-2.5 text-xs font-medium text-sub shadow-[0_0_0_1px_var(--color-line)]";

/**
 * 데이터 확인 시각. 데스크톱은 "● 12월 9일 오전 4:02 확인 · 오늘",
 * 모바일은 첫 화면을 아끼려 "● 오늘 확인"만 두고 누르면 정확한 시각을 펼친다.
 * 몇 일 전인지는 현재 날짜가 필요해 브라우저에서 붙인다(정적 페이지라 서버에서 계산하면 날짜가 지나도 "오늘"로 남는다).
 */
interface FreshnessPillProps {
  checkedAt: string;
  /** 홈 첫 화면처럼 모바일에서 줄여 보여 줄 때 */
  isCompactOnMobile?: boolean;
  className?: string;
}

export function FreshnessPill({
  checkedAt,
  isCompactOnMobile = false,
  className = "",
}: FreshnessPillProps) {
  const today = useSeoulToday();
  const [isExpanded, setIsExpanded] = useState(false);
  const relative = today ? relativeDayLabel(checkedAt, today) : null;
  const time = (
    <time dateTime={checkedAt}>{formatSeoulMonthDayTime(checkedAt)}</time>
  );

  return (
    <div className={className}>
      <p
        className={`${PILL} ${isCompactOnMobile ? "hidden sm:inline-flex" : "inline-flex"}`}
      >
        <span className="live-dot" aria-hidden />
        <span>
          {time} 확인
          {/* 날짜를 알기 전에도 폭을 잡아 둬 배지 크기가 바뀌지 않게 */}
          <span className="ml-1 inline-block min-w-[3.2em]">
            {relative && `· ${relative}`}
          </span>
        </span>
      </p>
      {isCompactOnMobile && (
        <div className="relative sm:hidden">
          <button
            type="button"
            onClick={() => setIsExpanded((value) => !value)}
            aria-expanded={isExpanded}
            className={`${PILL} inline-flex`}
          >
            <span className="live-dot" aria-hidden />
            <span className="inline-block min-w-[3.6em] text-left">
              {relative ? `${relative} 확인` : "확인"}
            </span>
          </button>
          {/* 정확한 시각은 아래 말풍선으로 (배지가 넓어져 제목을 덮지 않게) */}
          {isExpanded && (
            <p className="absolute top-full right-0 z-10 mt-1.5 rounded-xl bg-white px-3 py-2 text-xs whitespace-nowrap text-sub shadow-[0_8px_24px_rgba(16,24,20,0.12)]">
              {time} 확인
            </p>
          )}
        </div>
      )}
    </div>
  );
}
