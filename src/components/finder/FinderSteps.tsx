"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { PassRateBandPill } from "@/components/common/PassRateBandPill";
import Link from "@/components/common/Link";
import type { ExamRound, IsoDate } from "@/lib/data/types";
import { PREP_MONTH_OPTIONS, stageNamesOf, timingMonthsOf, type PrepMonths, type StartStage, type Timing } from "@/lib/finder/recommend";
import { addDays, formatShortDate } from "@/lib/schedule/date";
import { estimateRounds } from "@/lib/schedule/estimate";
import { roundNameOf } from "@/lib/schedule/roundName";
import { searchQualifications, type SearchItem } from "@/lib/search/searchQualifications";

/** 검색 전에 보여 줄 인기 종목 수 (한 화면에 다 보이게) */
const POPULAR_LIMIT = 8;
const DAYS_PER_MONTH = 30;

const OPTION =
  "group press flex w-full items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4 text-left transition-[background-color,box-shadow,transform] duration-200 hover:bg-brand-soft hover:shadow-[0_6px_20px_rgba(15,23,20,0.06)] aria-pressed:bg-brand-soft aria-pressed:ring-2 aria-pressed:ring-brand";

/** 목록 항목이 순서대로 올라오게 (globals.css의 .stagger) */
const staggerStyle = (index: number) => ({ "--i": index }) as CSSProperties;

function Question({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-[24px] leading-snug font-bold tracking-tight">{title}</h2>
      {hint && <p className="mt-2 text-[15px] text-sub">{hint}</p>}
    </div>
  );
}

/** 평소엔 화살표(마우스를 올리면 살짝 밀림), 고르면 체크가 튀어나온다 */
function Chevron() {
  return (
    <span className="relative flex h-6 w-6 shrink-0 items-center justify-center" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-sub transition-transform duration-200 group-hover:translate-x-0.5 group-aria-pressed:hidden">
        <path d="m9 5 7 7-7 7" />
      </svg>
      <span className="hidden h-6 w-6 animate-pop items-center justify-center rounded-full bg-brand text-white group-aria-pressed:flex">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 [--dash:24] [stroke-dasharray:24] animate-draw">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
    </span>
  );
}

/* 1단계: 종목 — 검색 전엔 인기 종목, 치면 바로 결과 */
export function StepQualification({ items, selectedSlug, onSelect }: { items: SearchItem[]; selectedSlug: string | null; onSelect: (item: SearchItem) => void }) {
  const [query, setQuery] = useState("");
  const popular = useMemo(() => [...items].filter((item) => item.popularity !== undefined).sort((a, b) => a.popularity! - b.popularity!).slice(0, POPULAR_LIMIT), [items]);
  const results = query.trim() ? searchQualifications(items, query) : popular;

  return (
    <section>
      <Question title="어떤 자격증을 준비하세요?" />
      <label className="flex items-center gap-2 rounded-2xl bg-white px-4 ring-brand focus-within:ring-2">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5 shrink-0 text-sub" aria-hidden>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
        <span className="sr-only">자격증 이름</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="예: 정보처리기사, 지게차, ㅈㄱㄱㅅ"
          enterKeyHint="search"
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-sub"
        />
      </label>
      <p className="mt-5 mb-2 px-1 text-[13px] font-semibold text-sub">{query.trim() ? "검색 결과" : "많이 찾는 자격증"}</p>
      {results.length === 0 ? (
        <p className="rounded-2xl bg-white px-5 py-6 text-center text-sm text-sub">찾는 자격증이 없어요. 이름을 다시 확인해 주세요.</p>
      ) : (
        <ul className="space-y-2">
          {results.map((item, index) => (
            <li key={item.slug} className="stagger" style={staggerStyle(index)}>
              <button type="button" aria-pressed={item.slug === selectedSlug} onClick={() => onSelect(item)} className={OPTION}>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{item.name}</span>
                  <span className="text-[13px] text-sub">{item.grade}</span>
                </span>
                <Chevron />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const monthLabelOf = (month: string) => `${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월`;

/* 2단계: 시기 — 처음부터/다음 단계만을 고른 뒤, 가장 빠른 회차 또는 시험이 있는 달 */
export function StepTiming({ item, rounds, today, startStage, selected, onStartStage, onSelect }: {
  item: SearchItem;
  rounds: ExamRound[];
  today: IsoDate;
  startStage: StartStage;
  selected: Timing | null;
  onStartStage: (stage: StartStage) => void;
  onSelect: (timing: Timing) => void;
}) {
  const [firstName, secondName] = stageNamesOf(rounds);
  const months = timingMonthsOf(rounds, startStage, today);
  const examName = startStage === 0 ? firstName : (secondName ?? firstName);

  return (
    <section>
      <Question title={`${examName} 시험, 언제 보고 싶으세요?`} hint={item.name} />
      {secondName && (
        <div role="radiogroup" aria-label="볼 시험" className="relative mb-5 grid grid-cols-2 gap-1 rounded-full bg-line/60 p-1">
          {/* 고른 쪽으로 미끄러지는 흰 받침 */}
          <span
            aria-hidden
            className={`absolute inset-y-1 left-1 w-[calc(50%-6px)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${startStage === 1 ? "translate-x-[calc(100%+4px)]" : ""}`}
          />
          {([0, 1] as const).map((stage) => (
            <button
              key={stage}
              type="button"
              role="radio"
              aria-checked={startStage === stage}
              onClick={() => onStartStage(stage)}
              className="relative rounded-full py-2.5 text-sm font-semibold text-sub transition-colors duration-300 aria-checked:text-ink"
            >
              {stage === 0 ? `${firstName}부터` : `${secondName}만 (${firstName} 합격)`}
            </button>
          ))}
        </div>
      )}
      {months.length === 0 ? (
        <NoRoundLeft item={item} rounds={rounds} />
      ) : (
        // 처음/다음 단계를 바꾸면 고를 달이 달라지므로 목록을 다시 올린다
        <ul key={startStage} className="space-y-2">
          <li className="stagger" style={staggerStyle(0)}>
            <button type="button" aria-pressed={selected?.kind === "asap"} onClick={() => onSelect({ kind: "asap" })} className={OPTION}>
              <span>
                <span className="block font-semibold">준비되는 대로 가장 빨리</span>
                <span className="text-[13px] text-sub">준비 기간 뒤 첫 회차로 골라 드려요</span>
              </span>
              <Chevron />
            </button>
          </li>
          {months.map((month, index) => (
            <li key={month} className="stagger" style={staggerStyle(index + 1)}>
              <button type="button" aria-pressed={selected?.kind === "month" && selected.month === month} onClick={() => onSelect({ kind: "month", month })} className={OPTION}>
                <span className="font-semibold">{monthLabelOf(month)}</span>
                <Chevron />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** 예상 시기에서 보여 줄 회차 수 (한눈에 들어오게) */
const ESTIMATE_PREVIEW_ROUNDS = 3;

/** 남은 회차가 없을 때: 다음 해는 공고 전이므로 직전 해 기준 예상 시기(참고·예상)와 알림 받기 */
function NoRoundLeft({ item, rounds }: { item: SearchItem; rounds: ExamRound[] }) {
  const latestYear = Math.max(0, ...rounds.map((round) => round.year));
  const estimates = estimateRounds(rounds.filter((round) => round.year === latestYear)).slice(0, ESTIMATE_PREVIEW_ROUNDS);

  return (
    <div className="rounded-2xl bg-white p-5">
      <p className="font-semibold">{latestYear > 0 ? `${latestYear + 1}년 일정은 아직 공고 전이에요` : "지금 접수할 수 있는 회차가 없어요"}</p>
      {estimates.length > 0 && (
        <>
          <p className="mt-1 text-sm text-sub">{latestYear}년과 비슷하다면 이 무렵이에요.</p>
          <ul className="mt-4 space-y-2.5">
            {estimates.map((estimate) => (
              <li key={estimate.round} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold">{roundNameOf(estimate.round)}</span>
                <span className="text-right text-sub">{estimate.lines.slice(0, 2).map((line) => `${line.label} ${line.when}`).join(" · ")}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 inline-block rounded-full bg-warn-soft px-2.5 py-0.5 text-[11px] font-semibold text-warn">참고·예상 (공고 전)</p>
        </>
      )}
      <Link href={`/exam/${encodeURIComponent(item.slug)}#alerts`} className="press mt-5 block w-full rounded-full bg-brand py-3 text-center text-sm font-bold text-white hover:bg-brand-strong">
        공고되면 알림 받기
      </Link>
    </div>
  );
}

/* 3단계: 준비 기간 — 추천값은 근거 데이터가 없어 정하지 않고, 합격률 구간만 참고로 */
export function StepPrep({ item, today, selected, onSelect }: { item: SearchItem; today: IsoDate; selected: PrepMonths | null; onSelect: (months: PrepMonths) => void }) {
  return (
    <section>
      <Question title="준비 기간은 얼마나 잡을까요?" hint="전공·경험에 따라 달라요. 나에게 맞는 기간을 골라 주세요." />
      <ul className="grid grid-cols-2 gap-2">
        {PREP_MONTH_OPTIONS.map((months, index) => (
          <li key={months} className="stagger" style={staggerStyle(index)}>
            <button type="button" aria-pressed={selected === months} onClick={() => onSelect(months)} className={`${OPTION} flex-col items-start! gap-0.5!`}>
              <span className="text-lg font-bold">{months}개월</span>
              <span className="num text-[13px] text-sub">{formatShortDate(addDays(today, months * DAYS_PER_MONTH))}까지</span>
            </button>
          </li>
        ))}
      </ul>
      {item.passRateBand && (
        <p className="stagger mt-5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-sub" style={staggerStyle(PREP_MONTH_OPTIONS.length)}>
          참고: 이 자격증은 작년 <PassRateBandPill band={item.passRateBand} /> 종목이에요
        </p>
      )}
    </section>
  );
}
