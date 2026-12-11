"use client";

import type { ExamRound, IsoDate } from "@/lib/data/types";
import { formatDday, formatShortDate } from "@/lib/schedule/date";
import { getNextEvent, type UpcomingEvent } from "@/lib/schedule/status";
import { roundStatusTimeline } from "@/lib/schedule/statusTimeline";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { RoundProgress } from "./RoundProgress";
import { ShareCardButton } from "./ShareCardButton";
import { StatusBadge } from "./StatusBadge";
import { roundTitleOf } from "@/lib/schedule/roundName";

const CARD = "rounded-card bg-white p-6";

/** 다음 일정과 D-day. 현재 날짜가 필요해 브라우저에서만 그린다. */
export function NextEventCard({ rounds, nextYear, qualificationName }: { rounds: ExamRound[]; nextYear: number; qualificationName: string }) {
  const today = useSeoulToday();
  if (!today) return <div className="skeleton h-[236px] rounded-card" aria-hidden />;

  const next = getNextEvent(rounds, today);
  return next ? <UpcomingEventCard event={next} today={today} qualificationName={qualificationName} /> : <NoUpcomingEvent nextYear={nextYear} />;
}

function UpcomingEventCard({ event, today, qualificationName }: { event: UpcomingEvent; today: IsoDate; qualificationName: string }) {
  const roundTitle = roundTitleOf(event.round.year, event.round.round);
  return (
    <div className={`${CARD} flex flex-col`} data-testid="next-event">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-semibold text-sub">
          다음 일정 · {roundTitle}
        </p>
        <StatusBadge timeline={roundStatusTimeline(event.round)} />
      </div>
      <p className="num mt-4 text-[44px] leading-none font-bold tracking-tight text-brand-strong" data-testid="dday">
        {formatDday(event.days)}
      </p>
      <p className="mt-3 text-[17px] font-bold">{event.label}</p>
      <div className="flex items-center justify-between gap-3">
        <p className="num text-sm text-sub">{formatShortDate(event.date)}</p>
        <ShareCardButton
          content={{ qualificationName, label: event.label, dday: formatDday(event.days), detail: `${roundTitle} · ${formatShortDate(event.date)}` }}
        />
      </div>
      <div className="mt-auto pt-6">
        <RoundProgress round={event.round} today={today} />
      </div>
    </div>
  );
}

function NoUpcomingEvent({ nextYear }: { nextYear: number }) {
  return (
    <div className={CARD} data-testid="next-event">
      <p className="font-semibold">남은 일정이 없습니다</p>
      <p className="mt-1 text-sm text-sub">{nextYear}년 일정이 공고되면 자동으로 반영됩니다.</p>
    </div>
  );
}
