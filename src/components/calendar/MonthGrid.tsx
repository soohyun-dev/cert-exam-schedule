import type { IsoDate } from "@/lib/data/types";
import { monthGrid, type EventCategory, type YearMonth } from "@/lib/schedule/calendarView";
import { CATEGORY_DOT, CATEGORY_LABELS } from "./categoryStyles";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

interface MonthGridProps {
  month: YearMonth;
  today: IsoDate;
  categoriesByDate: Record<IsoDate, EventCategory[]>;
  selectedDate: IsoDate | null;
  onSelectDate: (date: IsoDate | null) => void;
}

/** 월 달력. 날짜마다 일정 종류를 색 점으로 표시하고, 누르면 그날 일정만 고른다 */
export function MonthGrid({ month, today, categoriesByDate, selectedDate, onSelectDate }: MonthGridProps) {
  return (
    <div>
      <div className="grid grid-cols-7 text-center text-xs text-zinc-500">
        {WEEKDAYS.map((day, i) => (
          <div key={day} className={`py-1.5 ${i === 0 ? "text-rose-500" : ""}`}>
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthGrid(month).flat().map((date, index) =>
          date ? (
            <DayCell
              key={date}
              date={date}
              isToday={date === today}
              isSelected={date === selectedDate}
              categories={categoriesByDate[date] ?? []}
              onClick={() => onSelectDate(date === selectedDate ? null : date)}
            />
          ) : (
            <div key={`blank-${index}`} aria-hidden />
          ),
        )}
      </div>
    </div>
  );
}

interface DayCellProps {
  date: IsoDate;
  isToday: boolean;
  isSelected: boolean;
  categories: EventCategory[];
  onClick: () => void;
}

function DayCell({ date, isToday, isSelected, categories, onClick }: DayCellProps) {
  const day = Number(date.slice(8));
  const summary = categories.map((c) => CATEGORY_LABELS[c]).join(", ");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={`${Number(date.slice(5, 7))}월 ${day}일${summary ? ` 일정: ${summary}` : ""}`}
      className={`flex aspect-square flex-col items-center justify-start gap-1 rounded-lg pt-1.5 text-sm sm:aspect-auto sm:h-16 ${
        isSelected ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
      }`}
    >
      <span className={isToday && !isSelected ? "rounded-full bg-emerald-600 px-1.5 font-bold text-white" : ""}>{day}</span>
      <span className="flex gap-0.5" aria-hidden>
        {categories.map((category) => (
          <span key={category} className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[category]}`} />
        ))}
      </span>
    </button>
  );
}
