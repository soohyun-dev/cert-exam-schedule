"use client";

import Link from "@/components/common/Link";
import { QuickAlert } from "@/components/exam/QuickAlert";
import type { ExamRound, IsoDate, Period } from "@/lib/data/types";
import { recommend, type FinderAnswers, type RoundPick } from "@/lib/finder/recommend";
import { roundKeyOf } from "@/lib/planner/plan";
import { formatDday, formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import { roundTitleOf } from "@/lib/schedule/roundName";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { SITE } from "@/lib/site";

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
      <div className="mb-2">
        <p className="text-[13px] font-semibold text-brand-strong">{item.name}</p>
        <h2 className="mt-1 text-[24px] leading-snug font-bold tracking-tight">{pick ? "이 회차를 추천해요" : "준비 기간 안에 볼 회차가 없어요"}</h2>
        <p className="mt-2 text-[15px] text-sub">
          <span className="num">{formatShortDate(readyOn)}</span>까지 준비를 마치는 기준이에요.
        </p>
      </div>

      {pick ? <PickCard item={item} rounds={rounds} pick={pick} /> : <NoPick examPath={examPath} hasAlternatives={alternatives.length > 0} />}

      {alternatives.length > 0 && (
        <div className="rounded-card bg-white p-5">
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

      <div className="flex items-center justify-between gap-3 px-1 pt-2 text-sm">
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

      <ol className="relative space-y-4 border-l-2 border-line pl-5">
        <TimelineItem label={`${pick.stage.label} 원서접수`} period={pick.registration} isHighlighted={isOpen} />
        <TimelineItem label={pick.stage.examLabel} period={pick.exam} isHighlighted={!isOpen} />
        {pick.stage.pass && <TimelineItem label={pick.stage.passLabel} period={{ start: pick.stage.pass, end: pick.stage.pass }} />}
        {pick.laterStages.map((stage) => stage.exam && <TimelineItem key={stage.label} label={stage.examLabel} period={stage.exam} />)}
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
  if (pick.status.kind === "open") {
    return <span className="num shrink-0 rounded-full bg-brand-soft px-3 py-1 text-[13px] font-bold text-brand-strong">접수 중 · 마감 {formatDday(pick.status.daysLeft)}</span>;
  }
  return <span className="num shrink-0 rounded-full bg-info-soft px-3 py-1 text-[13px] font-bold text-info">접수 {formatDday(pick.status.daysUntil)}</span>;
}

function TimelineItem({ label, period, isHighlighted = false }: { label: string; period: Period; isHighlighted?: boolean }) {
  return (
    <li className="relative">
      <span className={`absolute top-1.5 -left-[27px] h-3 w-3 rounded-full ring-4 ring-white ${isHighlighted ? "bg-brand" : "bg-line"}`} aria-hidden />
      <p className={`text-[13px] ${isHighlighted ? "font-semibold text-brand-strong" : "text-sub"}`}>{label}</p>
      <p className="num font-semibold">{formatShortPeriod(period)}</p>
    </li>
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
