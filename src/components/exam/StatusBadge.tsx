"use client";

import type { ExamRound } from "@/lib/data/types";
import { getRoundStatus, statusLabel, type Badge } from "@/lib/schedule/status";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";

const BADGE_STYLES: Record<Badge, string> = {
  "접수 예정": "bg-sky-50 text-sky-700 ring-sky-600/20",
  "접수 중": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  마감: "bg-amber-50 text-amber-800 ring-amber-600/20",
  "시험 완료": "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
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
  return <span className="inline-block h-6 w-20 animate-pulse rounded-full bg-zinc-100" aria-hidden />;
}
