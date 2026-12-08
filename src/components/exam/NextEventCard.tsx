"use client";

import type { ExamRound } from "@/lib/data/types";
import { formatDday, formatShortDate } from "@/lib/schedule/date";
import { getNextEvent, type UpcomingEvent } from "@/lib/schedule/status";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { StatusBadge } from "./StatusBadge";

const CARD = "rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800";

/** 다음 일정과 D-day. 현재 날짜가 필요해 브라우저에서만 그린다. */
export function NextEventCard({ rounds, nextYear }: { rounds: ExamRound[]; nextYear: number }) {
  const today = useSeoulToday();
  if (!today) return <div className="h-28 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" aria-hidden />;

  const next = getNextEvent(rounds, today);
  return next ? <UpcomingEventCard event={next} /> : <NoUpcomingEvent nextYear={nextYear} />;
}

function UpcomingEventCard({ event }: { event: UpcomingEvent }) {
  return (
    <div className={CARD} data-testid="next-event">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          다음 일정 · {event.round.year}년 제{event.round.round}회
        </p>
        <StatusBadge round={event.round} />
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <p className="text-lg font-bold">{event.label}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{formatShortDate(event.date)}</p>
        </div>
        <p className="text-3xl font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400" data-testid="dday">
          {formatDday(event.days)}
        </p>
      </div>
    </div>
  );
}

function NoUpcomingEvent({ nextYear }: { nextYear: number }) {
  return (
    <div className={CARD} data-testid="next-event">
      <p className="font-semibold">남은 일정이 없습니다</p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{nextYear}년 일정이 공고되면 자동으로 반영됩니다.</p>
    </div>
  );
}
