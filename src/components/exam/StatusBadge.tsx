"use client";

import type { ExamRound } from "@/lib/data/types";
import { getRoundStatus, statusLabel, type Badge } from "@/lib/schedule/status";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";

const BADGE_STYLES: Record<Badge, string> = {
  "접수 예정": "bg-info-soft text-info ring-info/20",
  "접수 중": "bg-brand-soft text-brand-strong ring-brand/20",
  마감: "bg-warn-soft text-warn ring-warn/20",
  "시험 완료": "bg-canvas text-sub ring-line",
};

/** 회차 상태 배지. 현재 날짜가 필요해 브라우저에서만 그린다. */
export function StatusBadge({ round }: { round: ExamRound }) {
  const today = useSeoulToday();
  if (!today) return <BadgeSkeleton />;

  const status = getRoundStatus(round, today);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${BADGE_STYLES[status.badge]}`}
      data-badge={status.badge}
    >
      {statusLabel(status)}
    </span>
  );
}

function BadgeSkeleton() {
  return <span className="inline-block h-6 w-20 skeleton rounded-full " aria-hidden />;
}
