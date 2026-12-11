"use client";

import { useRef, useState } from "react";
import type { Grade, IsoDate } from "@/lib/data/types";
import { useFavorites } from "@/lib/favorites/useFavorites";
import { useStaticJson } from "@/lib/http/useStaticJson";
import { buildMonthAgenda, filterByGrade, filterByMembers, shiftMonth, yearMonthOf, type YearMonth } from "@/lib/schedule/calendarView";
import type { RoundGroup, RoundGroupMembers } from "@/lib/schedule/roundGroups";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { AgendaList } from "./AgendaList";
import { CATEGORY_DOT, CATEGORY_LABELS } from "./categoryStyles";
import { GradeFilter } from "./GradeFilter";
import { MonthGrid, MonthGridSkeleton } from "./MonthGrid";

const LAYOUT = "grid items-start gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]";
const PANEL = "rounded-card bg-white p-4 sm:p-6";
/** 회차 묶음의 전체 종목 색인 ("내 종목만"을 켤 때만 받는다) */
const MEMBERS_PATH = "/api/round-group-members";
/** 일정 목록 윗부분이 화면 아래쪽 이만큼 안에도 없으면 날짜를 눌렀을 때 목록으로 내려 준다 */
const LIST_VISIBLE_MARGIN = 120;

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
  const [isMineOnly, setIsMineOnly] = useState(false);
  const { favorites } = useFavorites();
  const members = useStaticJson<RoundGroupMembers>(MEMBERS_PATH, isMineOnly);
  const listRef = useRef<HTMLElement>(null);

  if (!today) return <CalendarSkeleton />;

  const hasFavorites = favorites.length > 0;
  const shouldFilterMine = isMineOnly && hasFavorites;
  const mineGroups =
    shouldFilterMine && members.state === "ready" ? filterByMembers(groups, members.data, favorites.map((f) => f.slug)) : groups;
  const month = chosenMonth ?? clampMonth(yearMonthOf(today), firstMonth, lastMonth);
  const agenda = buildMonthAgenda(filterByGrade(mineGroups, grade), month);
  const visibleItems = selectedDate
    ? agenda.items.filter(({ window }) => window.period.start <= selectedDate && selectedDate <= window.period.end)
    : agenda.items;

  const moveMonth = (delta: number) => {
    setChosenMonth(clampMonth(shiftMonth(month, delta), firstMonth, lastMonth));
    setSelectedDate(null);
  };

  // 모바일은 목록이 달력 아래에 있어, 날짜를 눌러도 목록이 화면 밖이면 바뀐 걸 모른다
  const selectDate = (date: IsoDate | null) => {
    setSelectedDate(date);
    const list = listRef.current;
    if (!date || !list || list.getBoundingClientRect().top < window.innerHeight - LIST_VISIBLE_MARGIN) return;
    list.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const [year, monthNumber] = month.split("-").map(Number);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <GradeFilter value={grade} onChange={setGrade} />
        {hasFavorites && (
          <button
            type="button"
            onClick={() => setIsMineOnly((value) => !value)}
            aria-pressed={isMineOnly}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${isMineOnly ? "bg-brand-soft text-brand-strong" : "bg-white text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"}`}
          >
            ★ 내 종목만{shouldFilterMine && members.state === "loading" ? " (불러오는 중)" : ""}
          </button>
        )}
      </div>
      {/* 넓은 화면: 왼쪽 달력, 오른쪽 일정 목록(스크롤해도 따라옴) */}
      <div className={LAYOUT}>
        <div className={`${PANEL} space-y-4`}>
          <div className="flex items-center justify-between">
            <MonthButton label="이전 달" symbol="‹" disabled={month <= firstMonth} onClick={() => moveMonth(-1)} />
            <h2 className="num text-lg font-bold" aria-live="polite">
              {year}년 {monthNumber}월
            </h2>
            <MonthButton label="다음 달" symbol="›" disabled={month >= lastMonth} onClick={() => moveMonth(1)} />
          </div>
          <MonthGrid
            month={month}
            today={today}
            categoriesByDate={agenda.categoriesByDate}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
          />
          <Legend />
        </div>

        <section ref={listRef} className={`${PANEL} scroll-mt-20 space-y-2 xl:sticky xl:top-8 xl:max-h-[calc(100dvh-4rem)] xl:overflow-y-auto`} aria-label="일정 목록">
          <h3 className="text-[15px] font-bold">
            {selectedDate ? `${Number(selectedDate.slice(5, 7))}월 ${Number(selectedDate.slice(8))}일 일정` : `${monthNumber}월 전체 일정`}{" "}
            <span className="text-brand-strong">{visibleItems.length}</span>건
          </h3>
          <AgendaList items={visibleItems} emptyMessage={selectedDate ? "이날은 일정이 없습니다." : "이달에는 일정이 없습니다."} />
        </section>
      </div>
    </div>
  );
}

/** 실제 달력과 같은 틀로 자리를 잡아 하이드레이션 뒤 레이아웃이 밀리지 않게 한다 */
function CalendarSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <GradeFilter value={null} onChange={() => {}} />
      <div className={LAYOUT}>
        <div className={`${PANEL} space-y-4`}>
          <div className="h-10" />
          <MonthGridSkeleton />
          <Legend />
        </div>
        <div className={`${PANEL} skeleton h-64`} />
      </div>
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
      className="press flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-xl hover:bg-line disabled:opacity-30"
    >
      {symbol}
    </button>
  );
}

function Legend() {
  return (
    <ul className="flex gap-4 text-xs text-sub">
      {(Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[]).map((category) => (
        <li key={category} className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${CATEGORY_DOT[category]}`} aria-hidden />
          {CATEGORY_LABELS[category]}
        </li>
      ))}
    </ul>
  );
}
