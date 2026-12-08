"use client";

import { useState } from "react";
import type { Grade, IsoDate } from "@/lib/data/types";
import { buildMonthAgenda, filterByGrade, shiftMonth, yearMonthOf, type YearMonth } from "@/lib/schedule/calendarView";
import type { RoundGroup } from "@/lib/schedule/roundGroups";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { AgendaList } from "./AgendaList";
import { CATEGORY_DOT, CATEGORY_LABELS } from "./categoryStyles";
import { GradeFilter } from "./GradeFilter";
import { MonthGrid, MonthGridSkeleton } from "./MonthGrid";

interface YearCalendarProps {
  groups: RoundGroup[];
  /** 이동할 수 있는 첫 달·마지막 달 */
  firstMonth: YearMonth;
  lastMonth: YearMonth;
}

const clampMonth = (month: YearMonth, first: YearMonth, last: YearMonth) => (month < first ? first : month > last ? last : month);

/** 등급 필터가 있는 월별 달력. 오늘 날짜가 필요해 브라우저에서 그린다 */
export function YearCalendar({ groups, firstMonth, lastMonth }: YearCalendarProps) {
  const today = useSeoulToday();
  const [chosenMonth, setChosenMonth] = useState<YearMonth | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [selectedDate, setSelectedDate] = useState<IsoDate | null>(null);

  if (!today) return <CalendarSkeleton />;

  const month = chosenMonth ?? clampMonth(yearMonthOf(today), firstMonth, lastMonth);
  const agenda = buildMonthAgenda(filterByGrade(groups, grade), month);
  const visibleItems = selectedDate
    ? agenda.items.filter(({ window }) => window.period.start <= selectedDate && selectedDate <= window.period.end)
    : agenda.items;

  const moveMonth = (delta: number) => {
    setChosenMonth(clampMonth(shiftMonth(month, delta), firstMonth, lastMonth));
    setSelectedDate(null);
  };

  const [year, monthNumber] = month.split("-").map(Number);
  return (
    <div className="space-y-5">
      <GradeFilter value={grade} onChange={setGrade} />

      <div className="flex items-center justify-between">
        <MonthButton label="이전 달" symbol="‹" disabled={month <= firstMonth} onClick={() => moveMonth(-1)} />
        <h2 className="text-lg font-bold" aria-live="polite">
          {year}년 {monthNumber}월
        </h2>
        <MonthButton label="다음 달" symbol="›" disabled={month >= lastMonth} onClick={() => moveMonth(1)} />
      </div>

      <MonthGrid
        month={month}
        today={today}
        categoriesByDate={agenda.categoriesByDate}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      <Legend />

      <section className="space-y-2" aria-label="일정 목록">
        <h3 className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
          {selectedDate ? `${Number(selectedDate.slice(5, 7))}월 ${Number(selectedDate.slice(8))}일 일정` : `${monthNumber}월 전체 일정`}{" "}
          {visibleItems.length}건
        </h3>
        <AgendaList items={visibleItems} emptyMessage={selectedDate ? "이날은 일정이 없습니다." : "이달에는 일정이 없습니다."} />
      </section>
    </div>
  );
}

/** 실제 달력과 같은 틀로 자리를 잡아 하이드레이션 뒤 레이아웃이 밀리지 않게 한다 */
function CalendarSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <GradeFilter value={null} onChange={() => {}} />
      <div className="h-11" />
      <MonthGridSkeleton />
      <Legend />
    </div>
  );
}

function MonthButton({ label, symbol, disabled, onClick }: { label: string; symbol: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg px-3 py-1.5 text-xl hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-900"
    >
      {symbol}
    </button>
  );
}

function Legend() {
  return (
    <ul className="flex gap-4 text-xs text-zinc-500 dark:text-zinc-400">
      {(Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[]).map((category) => (
        <li key={category} className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${CATEGORY_DOT[category]}`} aria-hidden />
          {CATEGORY_LABELS[category]}
        </li>
      ))}
    </ul>
  );
}
