"use client";

import { statusLabel, type Badge } from "@/lib/schedule/status";
import { expandTimeline, statusOn, type CompactStatusStep } from "@/lib/schedule/statusTimeline";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";

const BADGE_STYLES: Record<Badge, string> = {
  "접수 예정": "bg-info-soft text-info",
  "접수 중": "bg-brand-soft text-brand-strong",
  마감: "bg-warn-soft text-warn",
  "발표 대기": "bg-info-soft text-info",
  "시험 완료": "bg-canvas text-sub",
};

/**
 * 회차 상태 배지. 현재 날짜가 필요해 브라우저에서만 그린다.
 * 회차 전체 대신 서버에서 미리 계산한 상태 구간(roundStatusTimeline)만 받아 페이지를 가볍게 한다.
 */
export function StatusBadge({ timeline }: { timeline: CompactStatusStep[] }) {
  const today = useSeoulToday();
  if (!today) return <BadgeSkeleton />;

  const status = statusOn(expandTimeline(timeline), today);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${BADGE_STYLES[status.badge]}`}
      data-badge={status.badge}
    >
      {statusLabel(status)}
    </span>
  );
}

function BadgeSkeleton() {
  return <span className="inline-block h-6 w-20 skeleton rounded-full " aria-hidden />;
}
