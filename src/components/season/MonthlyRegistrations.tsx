"use client";

import Link from "@/components/common/Link";
import { useEffect, useRef, useState } from "react";
import { formatDday, formatShortPeriod } from "@/lib/schedule/date";
import {
  defaultMonthOn,
  monthPagePath,
  registrationBarKeyOf,
  registrationHighlightOn,
  registrationStateOn,
  type RegistrationMonth,
  type RegistrationRow,
  type RegistrationState,
} from "@/lib/schedule/season";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { RegistrationCalendar } from "./RegistrationCalendar";
import type { IsoDate } from "@/lib/data/types";

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
/** 맨 위 카드에 바로 보여 줄 접수 중 일정 수. 나머지는 "N건 더"로 */
const HIGHLIGHT_OPEN_LIMIT = 3;
/** 이 날 수 안에 시작하는 접수는 강조한다 */
const SOON_DAYS = 7;

interface MonthlyRegistrationsProps {
  year: number;
  months: RegistrationMonth[];
  /** 브라우저 날짜를 알기 전(정적 HTML)에 펼쳐 둘 달. 빌드 날짜 기준 */
  fallbackMonth: number | null;
  /** 그해 접수가 다 끝났을 때 보낼 다음 해 페이지 (없으면 null) */
  nextYearHref: string | null;
}

/**
 * 월별 원서접수: 맨 위에 "지금 할 일"(접수 중 / 다음 접수), 그 아래 달을 골라 한 달씩 본다.
 * 모든 달의 목록은 HTML에 들어 있고(검색엔진용) 고른 달만 보인다.
 */
export function MonthlyRegistrations({ year, months, fallbackMonth, nextYearHref }: MonthlyRegistrationsProps) {
  const today = useSeoulToday();
  const [pickedMonth, setPickedMonth] = useState<number | null>(null);
  const selectedMonth = pickedMonth ?? (today ? defaultMonthOn(months, year, today) : fallbackMonth);
  const [hoveredBarKey, setHoveredBarKey] = useState<string | null>(null);
  const counts = new Map(months.map((m) => [m.month, m.rows.length]));
  const monthNumbers = months.map((m) => m.month);
  const selectedIndex = selectedMonth === null ? -1 : monthNumbers.indexOf(selectedMonth);
  const moveMonth = (delta: -1 | 1) => setPickedMonth(monthNumbers[selectedIndex + delta]);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <HighlightCard months={months} today={today} year={year} nextYearHref={nextYearHref} />
        <MonthTabs selectedMonth={selectedMonth} counts={counts} onSelect={setPickedMonth} />
        {months.map(({ month, rows }) => (
          <section
            key={month}
            id={`month-${month}`}
            hidden={month !== selectedMonth}
            aria-labelledby={`month-${month}-heading`}
            className="rounded-card bg-white p-3 sm:p-4"
          >
            <div className="flex items-center justify-between gap-3 px-2 pt-1 pb-2">
              <h3 id={`month-${month}-heading`} className="font-bold">
                {month}월 원서접수 <span className="num text-brand-strong">{rows.length}</span>건
              </h3>
              <Link href={monthPagePath(year, month)} className="shrink-0 text-sm font-semibold text-brand-strong hover:underline">
                {month}월만 보기 →
              </Link>
            </div>
            <ul>
              {rows.map((row) => (
                <RegistrationItem key={row.key} row={row} today={today} onHover={setHoveredBarKey} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {selectedMonth !== null && (
        <div className="hidden xl:block">
          <div className="sticky top-8">
            <RegistrationCalendar
              year={year}
              month={selectedMonth}
              rows={months.flatMap((m) => m.rows)}
              today={today}
              hoveredBarKey={hoveredBarKey}
              canGoPrevious={selectedIndex > 0}
              canGoNext={selectedIndex >= 0 && selectedIndex < monthNumbers.length - 1}
              onMove={moveMonth}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/** 맨 위: 접수 중이면 마감 임박 순, 아니면 다음 접수까지 D-day */
function HighlightCard({
  months,
  today,
  year,
  nextYearHref,
}: {
  months: RegistrationMonth[];
  today: IsoDate | null;
  year: number;
  nextYearHref: string | null;
}) {
  if (!today) return <div className="skeleton h-44 rounded-card" aria-hidden />;
  const { open, next } = registrationHighlightOn(months, today);

  if (open.length > 0) {
    return (
      <div className="min-h-44 rounded-card bg-brand-soft p-5">
        <p className="text-sm font-semibold text-brand-strong">지금 접수 중</p>
        <p className="mt-1 text-[28px] leading-tight font-bold">
          <span className="num">{open.length}</span>건 접수하고 있어요
        </p>
        <ul className="mt-3 space-y-1.5">
          {open.slice(0, HIGHLIGHT_OPEN_LIMIT).map((row) => (
            <li key={row.key}>
              <Link href={row.href} className="press flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 text-sm hover:ring-2 hover:ring-brand/30">
                <span className="min-w-0 truncate">
                  <span className="font-semibold">{row.groupLabel}</span> <span className="text-sub">{row.title}</span>
                </span>
                <span className="num shrink-0 font-bold text-brand-strong">{closingLabel(registrationStateOn(row.period, today))}</span>
              </Link>
            </li>
          ))}
        </ul>
        {open.length > HIGHLIGHT_OPEN_LIMIT && <p className="mt-2 text-sm text-sub">외 {open.length - HIGHLIGHT_OPEN_LIMIT}건은 아래 목록에서 볼 수 있어요</p>}
      </div>
    );
  }

  if (next) {
    const state = registrationStateOn(next.period, today);
    const daysUntil = state.kind === "upcoming" ? state.daysUntil : 0;
    return (
      <Link href={next.href} className="press flex min-h-44 flex-col justify-between rounded-card bg-white p-5 hover:ring-2 hover:ring-brand/30">
        <div>
          <p className="text-sm font-semibold text-sub">다음 원서접수까지</p>
          <p className="num mt-1 text-[40px] leading-none font-bold text-brand-strong">{formatDday(daysUntil)}</p>
        </div>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {next.groupLabel} <span className="font-normal text-sub">{next.title}</span>
            </p>
            <p className="num text-sm text-sub">{formatShortPeriod(next.period)}</p>
          </div>
          <span className="shrink-0 text-sm font-semibold text-brand-strong">일정 보기 ›</span>
        </div>
      </Link>
    );
  }

  return (
    <div className="flex min-h-44 flex-col justify-center rounded-card bg-white p-5">
      <p className="text-sm font-semibold text-sub">{year}년 정기 시험 원서접수는 모두 끝났어요</p>
      {nextYearHref ? (
        <>
          <p className="mt-1 text-[22px] leading-snug font-bold">이제 {year + 1}년 일정을 준비할 때예요</p>
          <Link
            href={nextYearHref}
            className="press mt-4 inline-flex self-start rounded-full bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-strong"
          >
            {year + 1} 원서접수 보러 가기
          </Link>
        </>
      ) : (
        <p className="mt-1 text-sm text-sub">달을 골라 지난 일정을 볼 수 있어요.</p>
      )}
    </div>
  );
}

/** 1~12월 칩. 접수가 없는 달은 누를 수 없다. 모바일은 가로 스크롤, 고른 달이 가운데 오게 */
function MonthTabs({ selectedMonth, counts, onSelect }: { selectedMonth: number | null; counts: Map<number, number>; onSelect: (month: number) => void }) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !selected) return;
    list.scrollTo({ left: selected.offsetLeft - list.clientWidth / 2 + selected.clientWidth / 2, behavior: "smooth" });
  }, [selectedMonth]);

  return (
    <div ref={listRef} role="group" aria-label="월 선택" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {MONTHS.map((month) => {
        const count = counts.get(month) ?? 0;
        const isSelected = month === selectedMonth;
        return (
          <button
            key={month}
            type="button"
            disabled={count === 0}
            aria-pressed={isSelected}
            onClick={() => onSelect(month)}
            className={`flex shrink-0 flex-col items-center rounded-2xl px-3.5 py-2 text-sm font-semibold transition-colors disabled:opacity-40 ${
              isSelected ? "bg-ink text-white" : "bg-white text-ink hover:bg-canvas"
            }`}
          >
            {month}월
            <span className={`num text-xs font-medium ${isSelected ? "text-white/80" : "text-sub"}`}>{count}건</span>
          </button>
        );
      })}
    </div>
  );
}

/** 한 달의 원서접수 목록 (월별 페이지용). 상태는 브라우저 날짜로 */
export function RegistrationList({ rows }: { rows: RegistrationRow[] }) {
  const today = useSeoulToday();
  return (
    <ul>
      {rows.map((row) => (
        <RegistrationItem key={row.key} row={row} today={today} />
      ))}
    </ul>
  );
}

function RegistrationItem({ row, today, onHover }: { row: RegistrationRow; today: IsoDate | null; onHover?: (barKey: string | null) => void }) {
  const state = today ? registrationStateOn(row.period, today) : null;
  const isClosed = state?.kind === "closed";

  return (
    <li>
      <Link
        href={row.href}
        onMouseEnter={() => onHover?.(registrationBarKeyOf(row))}
        onMouseLeave={() => onHover?.(null)}
        className="press flex items-center gap-4 rounded-2xl px-2 py-3 hover:bg-canvas"
      >
        <DateTile date={row.period.start} isMuted={isClosed} />
        <div className="min-w-0 flex-1">
          <p className={`truncate font-semibold ${isClosed ? "text-sub" : ""}`}>{row.groupLabel}</p>
          <p className="truncate text-sm text-sub">{row.title}</p>
          <p className="num text-xs text-sub">{formatShortPeriod(row.period)}</p>
        </div>
        <StatePill state={state} />
      </Link>
    </li>
  );
}

/** 접수 시작일을 크게: 위에 달, 아래에 날짜 */
function DateTile({ date, isMuted }: { date: IsoDate; isMuted: boolean }) {
  const [, month, day] = date.split("-").map(Number);
  return (
    <div className={`flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 ${isMuted ? "bg-canvas text-sub" : "bg-brand-soft text-brand-strong"}`}>
      <span className="num text-[11px] font-semibold">{month}월</span>
      <span className="num text-xl leading-tight font-bold">{day}</span>
    </div>
  );
}

function StatePill({ state }: { state: RegistrationState | null }) {
  if (!state) return <span className="skeleton h-7 w-16 shrink-0 rounded-full" aria-hidden />;
  const { label, style } = pillOf(state);
  return <span className={`num shrink-0 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ${style}`}>{label}</span>;
}

function pillOf(state: RegistrationState): { label: string; style: string } {
  if (state.kind === "open") return { label: closingLabel(state), style: "bg-brand text-white" };
  if (state.kind === "closed") return { label: "마감", style: "bg-canvas text-sub" };
  const isSoon = state.daysUntil <= SOON_DAYS;
  return { label: formatDday(state.daysUntil), style: isSoon ? "bg-info-soft text-info" : "bg-canvas text-ink" };
}

/** 접수 중일 때: "오늘 마감" / "3일 남음" */
function closingLabel(state: RegistrationState): string {
  if (state.kind !== "open") return "";
  return state.daysLeft === 0 ? "오늘 마감" : `${state.daysLeft}일 남음`;
}
