"use client";

import type { MouseEvent } from "react";
import { googleCalendarUrl, GOOGLE_CALENDAR_TEMPLATE_URL } from "@/lib/calendar/google";
import { formatShortDate } from "@/lib/schedule/date";
import type { IsoDate } from "@/lib/data/types";

export interface GoogleCalendarItem {
  uid: string;
  /** 캘린더에 들어갈 일정 이름. 예: "[전기기사] 2027년 제1회 필기 원서접수" */
  title: string;
  /** 목록에 보일 짧은 이름 (종목명 뺀 것) */
  label: string;
  start: IsoDate;
  end: IsoDate;
}

/**
 * '구글 캘린더에 하나씩 추가' 목록. 일정이 담긴 링크 주소는 누르는 순간 만든다:
 * 한글이 퍼센트 인코딩돼 링크 하나가 800자 가까이 되고, 페이지 HTML과 RSC 데이터에 두 번씩 들어가 종목 페이지 무게를 키운다.
 * 설명(details)은 모든 일정이 같아(큐넷 확인 안내·페이지 주소) 한 번만 받는다.
 */
export function GoogleCalendarList({ items, details }: { items: GoogleCalendarItem[]; details: string }) {
  const fillHref = (item: GoogleCalendarItem) => (click: MouseEvent<HTMLAnchorElement>) => {
    click.currentTarget.href = googleCalendarUrl({ ...item, description: details });
  };
  return (
    <ul className="mt-3 divide-y divide-line text-sm">
      {items.map((item) => (
        <li key={item.uid} className="flex items-center justify-between gap-3 py-2">
          <span className="min-w-0">
            <span className="block truncate">{item.label}</span>
            <span className="text-xs text-sub">
              {formatShortDate(item.start)}
              {item.end !== item.start && ` ~ ${formatShortDate(item.end)}`}
            </span>
          </span>
          <a
            href={GOOGLE_CALENDAR_TEMPLATE_URL}
            onClick={fillHref(item)}
            onAuxClick={fillHref(item)}
            onContextMenu={fillHref(item)}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 font-semibold text-brand-strong hover:underline"
          >
            + 추가
          </a>
        </li>
      ))}
    </ul>
  );
}
