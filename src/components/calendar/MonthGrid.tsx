import type { IsoDate } from "@/lib/data/types";
import { monthGrid, type EventCategory, type YearMonth } from "@/lib/schedule/calendarView";
import { CATEGORY_DOT, CATEGORY_LABELS } from "./categoryStyles";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
// 달마다 4~6주로 높이가 바뀌면 아래 목록이 출렁이므로 항상 6주 칸을 그린다
const VISIBLE_WEEKS = 6;
const CELL = "aspect-square sm:aspect-auto sm:h-16";

function paddedCells(month: YearMonth): (IsoDate | null)[] {
  const cells = monthGrid(month).flat();
  return [...cells, ...Array<null>(VISIBLE_WEEKS * WEEKDAYS.length - cells.length).fill(null)];
}

function WeekdayHeader() {
  return (
    <div className="grid grid-cols-7 text-center text-xs text-zinc-500 dark:text-zinc-400">
      {WEEKDAYS.map((day, i) => (
        <div key={day} className={`py-1.5 ${i === 0 ? "text-rose-500" : ""}`}>
          {day}
        </div>
      ))}
    </div>
  );
}

/** 오늘 날짜를 알기 전(서버 렌더링) 같은 크기로 자리만 잡는다 */
export function MonthGridSkeleton() {
  return (
    <div aria-hidden>
      <WeekdayHeader />
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: VISIBLE_WEEKS * WEEKDAYS.length }, (_, i) => (
          <div key={i} className={`${CELL} animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900`} />
        ))}
      </div>
    </div>
  );
}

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
      <WeekdayHeader />
      <div className="grid grid-cols-7 gap-1">
        {paddedCells(month).map((date, index) =>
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
            <div key={`blank-${index}`} className={CELL} aria-hidden />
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
      className={`flex ${CELL} flex-col items-center justify-start gap-1 rounded-lg pt-1.5 text-sm ${
        isSelected ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
      }`}
    >
      {/* 접근성 이름에 보이는 숫자가 그대로 들어가도록 aria-label 대신 숨김 글자로 보탠다 */}
      <span className={isToday && !isSelected ? "rounded-full bg-emerald-700 px-1.5 font-bold text-white" : ""}>
        <span className="sr-only">{Number(date.slice(5, 7))}월 </span>
        {day}
        <span className="sr-only">일{summary ? ` 일정: ${summary}` : ""}</span>
      </span>
      <span className="flex gap-0.5" aria-hidden>
        {categories.map((category) => (
          <span key={category} className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[category]}`} />
        ))}
      </span>
    </button>
  );
}
