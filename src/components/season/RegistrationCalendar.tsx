"use client";

import Link from "next/link";
import type { IsoDate } from "@/lib/data/types";
import { monthGrid } from "@/lib/schedule/calendarView";
import {
  registrationStateOn,
  type RegistrationRow,
} from "@/lib/schedule/season";
import { layoutWeek, uniqueBars, type BarItem } from "@/lib/schedule/weekBars";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
// 달마다 4~6주로 높이가 바뀌면 옆 목록과 어긋나므로 항상 6주 칸을 그린다
const VISIBLE_WEEKS = 6;
/** 한 주에 그릴 막대 줄 수. 넘치면 날짜 칸에 "+N" */
const MAX_LANES = 3;

interface CalendarBar extends BarItem {
  href: string;
}

interface RegistrationCalendarProps {
  year: number;
  month: number;
  /** 그해 모든 접수 (앞 달에 시작해 이 달까지 이어지는 접수도 그린다) */
  rows: RegistrationRow[];
  today: IsoDate | null;
  /** 목록에서 가리킨 접수 (같은 이름·기간 막대를 강조) */
  hoveredBarKey: string | null;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onMove: (delta: -1 | 1) => void;
}

/** 목록 줄과 달력 막대를 잇는 키: 이름과 기간이 같으면 같은 막대 */
export function barKeyOf(row: RegistrationRow): string {
  return `${row.groupLabel}|${row.period.start}|${row.period.end}`;
}

/** 고른 달의 달력. 원서접수 기간을 날짜 칸을 가로지르는 막대로 그린다 */
export function RegistrationCalendar({
  year,
  month,
  rows,
  today,
  hoveredBarKey,
  canGoPrevious,
  canGoNext,
  onMove,
}: RegistrationCalendarProps) {
  const weeks = paddedWeeks(year, month);
  const bars = uniqueBars(
    rows.map((row): CalendarBar => ({
      key: barKeyOf(row),
      label: row.groupLabel,
      period: row.period,
      href: row.href,
    })),
  );

  return (
    <div className="rounded-card bg-white p-4">
      <div className="flex items-center justify-between px-1 pb-3">
        <MoveButton
          label="이전 달"
          isDisabled={!canGoPrevious}
          onClick={() => onMove(-1)}
        >
          ‹
        </MoveButton>
        <p className="font-bold">
          {year}년 {month}월
        </p>
        <MoveButton
          label="다음 달"
          isDisabled={!canGoNext}
          onClick={() => onMove(1)}
        >
          ›
        </MoveButton>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-sub">
        {WEEKDAYS.map((day, index) => (
          <div key={day} className={`pb-1.5 ${index === 0 ? "text-bad" : ""}`}>
            {day}
          </div>
        ))}
      </div>
      <div className="divide-y divide-line border-t border-line">
        {weeks.map((week, index) => (
          <Week
            key={index}
            week={week}
            bars={bars}
            today={today}
            hoveredBarKey={hoveredBarKey}
          />
        ))}
      </div>
    </div>
  );
}

function paddedWeeks(year: number, month: number): (IsoDate | null)[][] {
  const weeks = monthGrid(`${year}-${String(month).padStart(2, "0")}`);
  const blankWeek = Array<IsoDate | null>(WEEKDAYS.length).fill(null);
  return [
    ...weeks,
    ...Array.from({ length: VISIBLE_WEEKS - weeks.length }, () => blankWeek),
  ];
}

/** 한 주: 날짜 줄 + 막대 줄 MAX_LANES개 + "+N" 줄을 한 격자에 겹쳐 그린다 */
function Week({
  week,
  bars,
  today,
  hoveredBarKey,
}: {
  week: (IsoDate | null)[];
  bars: CalendarBar[];
  today: IsoDate | null;
  hoveredBarKey: string | null;
}) {
  const layout = layoutWeek(week, bars, MAX_LANES);
  return (
    <div className="grid grid-cols-7 grid-rows-[1.75rem_repeat(3,1.375rem)_1rem] gap-y-0.5 py-1">
      {week.map((date, col) => (
        <DayNumber
          key={col}
          date={date}
          col={col}
          isToday={date !== null && date === today}
        />
      ))}
      {layout.bars.map((bar) => (
        <Link
          key={bar.item.key}
          href={bar.item.href}
          title={bar.item.label}
          style={{
            gridColumn: `${bar.startCol + 1} / span ${bar.span}`,
            gridRow: bar.lane + 2,
          }}
          className={`mx-0.5 flex items-center truncate px-1.5 text-[11px] leading-none font-semibold ${barShape(bar)} ${barStyle(bar.item, today)} ${
            bar.item.key === hoveredBarKey ? "ring-2 ring-ink" : ""
          }`}
        >
          {bar.item.label}
        </Link>
      ))}
      {layout.hiddenByCol.map((count, col) =>
        count > 0 ? (
          <span
            key={col}
            style={{ gridColumn: col + 1, gridRow: MAX_LANES + 2 }}
            className="num px-1.5 text-[11px] leading-4 text-sub"
          >
            +{count}
          </span>
        ) : null,
      )}
    </div>
  );
}

function DayNumber({
  date,
  col,
  isToday,
}: {
  date: IsoDate | null;
  col: number;
  isToday: boolean;
}) {
  if (!date)
    return <span style={{ gridColumn: col + 1, gridRow: 1 }} aria-hidden />;
  return (
    <span
      style={{ gridColumn: col + 1, gridRow: 1 }}
      className="flex justify-center"
    >
      <span
        className={`num inline-flex size-6 items-center justify-center rounded-full text-xs ${
          isToday
            ? "bg-brand font-bold text-white"
            : col === 0
              ? "text-bad"
              : "text-ink"
        }`}
      >
        {Number(date.slice(8))}
      </span>
    </span>
  );
}

/** 주를 넘어 이어지는 쪽은 모서리를 각지게 */
function barShape({
  continuesBefore,
  continuesAfter,
}: {
  continuesBefore: boolean;
  continuesAfter: boolean;
}): string {
  return `${continuesBefore ? "rounded-l-none" : "rounded-l-md"} ${continuesAfter ? "rounded-r-none" : "rounded-r-md"}`;
}

function barStyle(bar: CalendarBar, today: IsoDate | null): string {
  if (!today) return "bg-canvas text-ink";
  const state = registrationStateOn(bar.period, today);
  if (state.kind === "open") return "bg-brand-soft text-brand-strong";
  if (state.kind === "closed") return "bg-canvas text-sub";
  return "bg-info-soft text-info";
}

function MoveButton({
  label,
  isDisabled,
  onClick,
  children,
}: {
  label: string;
  isDisabled: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={isDisabled}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full text-lg text-sub hover:bg-canvas hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}
