"use client";

import type { CSSProperties } from "react";
import Link from "@/components/common/Link";
import { QuickAlert } from "@/components/exam/QuickAlert";
import type { ExamRound, IsoDate, Period } from "@/lib/data/types";
import { recommend, type FinderAnswers, type RoundPick } from "@/lib/finder/recommend";
import { roundKeyOf } from "@/lib/planner/plan";
import { formatDday, formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import { roundTitleOf } from "@/lib/schedule/roundName";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { SITE } from "@/lib/site";

/** 결과 조각이 순서대로 올라오게 (globals.css의 .stagger) */
const staggerStyle = (index: number) => ({ "--i": index }) as CSSProperties;
/** 타임라인 점은 선이 그어지는 속도에 맞춰 하나씩 */
const DOT_DELAY_MS = 140;
const TIMELINE_START_MS = 260;

interface FinderResultProps {
  item: SearchItem;
  rounds: ExamRound[];
  today: IsoDate;
  answers: FinderAnswers;
  onRestart: () => void;
}

/*
 * 결과: 추천 회차 하나를 크게, 할 일 하나(접수 중이면 큐넷 접수, 아니면 알림)를 가장 눈에 띄게.
 * 다른 회차는 한 줄씩만. 자세한 일정은 종목 페이지로 보낸다.
 */
export function FinderResult({ item, rounds, today, answers, onRestart }: FinderResultProps) {
  const { pick, alternatives, readyOn } = recommend(rounds, today, answers);
  const examPath = `/exam/${encodeURIComponent(item.slug)}`;

  return (
    <section className="space-y-4">
      <div className="stagger mb-2" style={staggerStyle(0)}>
        {pick && <SuccessMark />}
        <p className="text-[13px] font-semibold text-brand-strong">{item.name}</p>
        <h2 className="mt-1 text-[24px] leading-snug font-bold tracking-tight">{pick ? "이 회차를 추천해요" : "준비 기간 안에 볼 회차가 없어요"}</h2>
        <p className="mt-2 text-[15px] text-sub">
          <span className="num">{formatShortDate(readyOn)}</span>까지 준비를 마치는 기준이에요.
        </p>
      </div>

      <div className="stagger" style={staggerStyle(1)}>
        {pick ? <PickCard item={item} rounds={rounds} pick={pick} /> : <NoPick examPath={examPath} hasAlternatives={alternatives.length > 0} />}
      </div>

      {alternatives.length > 0 && (
        <div className="stagger rounded-card bg-white p-5" style={staggerStyle(4)}>
          <p className="mb-2 text-[13px] font-semibold text-sub">{pick ? "이 회차가 어렵다면" : "가장 늦게 볼 수 있는 회차"}</p>
          <ul className="divide-y divide-line">
            {alternatives.map((alternative) => (
              <li key={roundKeyOf(alternative.round)} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-semibold">{roundTitleOf(alternative.round.year, alternative.round.round)}</span>
                <span className="num text-sub">시험 {formatShortPeriod(alternative.exam)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="stagger flex items-center justify-between gap-3 px-1 pt-2 text-sm" style={staggerStyle(5)}>
        <button type="button" onClick={onRestart} className="press rounded-full px-3 py-2 font-semibold text-sub hover:bg-white hover:text-ink">
          처음부터 다시
        </button>
        <Link href={examPath} className="press rounded-full px-3 py-2 font-semibold text-brand-strong hover:bg-white">
          전체 일정 보기 →
        </Link>
      </div>
    </section>
  );
}

function PickCard({ item, rounds, pick }: { item: SearchItem; rounds: ExamRound[]; pick: RoundPick }) {
  const isOpen = pick.status.kind === "open";
  return (
    <div className="space-y-5 rounded-card bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xl font-bold">{roundTitleOf(pick.round.year, pick.round.round)}</p>
          <p className="mt-0.5 text-sm text-sub">{pick.stage.label} 시험부터</p>
        </div>
        <StatusPill pick={pick} />
      </div>

      <ol className="relative space-y-4 pl-5">
        {/* 위에서 아래로 그어지는 선 */}
        <span aria-hidden className="absolute top-1 bottom-1 left-0 w-0.5 origin-top animate-grow-down rounded-full bg-line" style={{ animationDelay: `${TIMELINE_START_MS}ms` }} />
        {timelineOf(pick).map((entry, index) => (
          <TimelineItem key={entry.label} {...entry} order={index} />
        ))}
      </ol>

      {isOpen ? (
        <div className="space-y-3">
          <a href={SITE.qnetUrl} target="_blank" rel="noopener noreferrer" className="press block w-full rounded-full bg-brand py-3.5 text-center font-bold text-white hover:bg-brand-strong">
            큐넷에서 접수하기
          </a>
          <details className="group rounded-2xl bg-canvas px-4 py-3">
            <summary className="text-sm font-semibold">시험일 알림도 받기</summary>
            <div className="mt-3">
              <QuickAlert slug={item.slug} qualificationName={item.name} rounds={rounds} fixedRoundKey={roundKeyOf(pick.round)} />
            </div>
          </details>
        </div>
      ) : (
        <div>
          <p className="mb-3 text-sm text-sub">접수 시작을 놓치지 않게 알림을 받아 두세요.</p>
          <QuickAlert slug={item.slug} qualificationName={item.name} rounds={rounds} fixedRoundKey={roundKeyOf(pick.round)} />
        </div>
      )}
    </div>
  );
}

function StatusPill({ pick }: { pick: RoundPick }) {
  const POP = "num relative shrink-0 animate-pop rounded-full px-3 py-1 text-[13px] font-bold";
  if (pick.status.kind === "open") {
    return (
      <span className={`${POP} bg-brand-soft text-brand-strong`}>
        {/* 접수 중일 땐 살아 있는 점이 깜빡인다 */}
        <span className="live-dot mr-1.5 align-middle" aria-hidden />
        접수 중 · 마감 {formatDday(pick.status.daysLeft)}
      </span>
    );
  }
  return <span className={`${POP} bg-info-soft text-info`}>접수 {formatDday(pick.status.daysUntil)}</span>;
}

interface TimelineEntry {
  label: string;
  period: Period;
  isHighlighted?: boolean;
}

function timelineOf(pick: RoundPick): TimelineEntry[] {
  const isOpen = pick.status.kind === "open";
  return [
    { label: `${pick.stage.label} 원서접수`, period: pick.registration, isHighlighted: isOpen },
    { label: pick.stage.examLabel, period: pick.exam, isHighlighted: !isOpen },
    ...(pick.stage.pass ? [{ label: pick.stage.passLabel, period: { start: pick.stage.pass, end: pick.stage.pass } }] : []),
    ...pick.laterStages.flatMap((stage) => (stage.exam ? [{ label: stage.examLabel, period: stage.exam }] : [])),
  ];
}

function TimelineItem({ label, period, isHighlighted = false, order }: TimelineEntry & { order: number }) {
  const delay = TIMELINE_START_MS + order * DOT_DELAY_MS;
  return (
    <li className="relative animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <span className="absolute top-1.5 -left-[25px] flex h-3 w-3 items-center justify-center" aria-hidden>
        {isHighlighted && <span className="absolute inset-0 animate-ring rounded-full bg-brand/40" style={{ animationDelay: `${delay + 300}ms` }} />}
        <span className={`relative h-3 w-3 animate-pop rounded-full ring-4 ring-white ${isHighlighted ? "bg-brand" : "bg-line"}`} style={{ animationDelay: `${delay}ms` }} />
      </span>
      <p className={`text-[13px] ${isHighlighted ? "font-semibold text-brand-strong" : "text-sub"}`}>{label}</p>
      <p className="num font-semibold">{formatShortPeriod(period)}</p>
    </li>
  );
}

/** 찾았다는 표시: 원이 튀어나오고 체크가 그어진다 */
function SuccessMark() {
  return (
    <span className="mb-3 flex h-11 w-11 animate-pop items-center justify-center rounded-full bg-brand text-white shadow-[0_8px_24px_rgba(13,138,95,0.35)]" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 [--dash:24] [stroke-dasharray:24] animate-draw [animation-delay:0.2s]">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

function NoPick({ examPath, hasAlternatives }: { examPath: string; hasAlternatives: boolean }) {
  return (
    <div className="rounded-card bg-white p-6 text-center">
      <p className="text-sm text-sub">{hasAlternatives ? "준비 기간을 줄이거나, 아래 회차를 살펴보세요." : "올해 남은 회차가 없어요. 다음 일정이 공고되면 알려 드릴게요."}</p>
      <Link href={`${examPath}#alerts`} className="press mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white">
        공고되면 알림 받기
      </Link>
    </div>
  );
}
