import type { Grade, IsoDate } from "../data/types";
import { addDays, monthRangeOf } from "./date";
import type { RoundGroup, RoundGroupMembers } from "./roundGroups";
import { examWindows, registrationWindows, resultWindows, type ScheduleWindow } from "./windows";

/** 'YYYY-MM' */
export type YearMonth = string;

export type EventCategory = "registration" | "exam" | "result";

export interface AgendaItem {
  group: RoundGroup;
  category: EventCategory;
  window: ScheduleWindow;
}

export interface MonthAgenda {
  /** 그달에 걸친 일정. 시작일 순 */
  items: AgendaItem[];
  /** 날짜별로 걸친 일정 종류 (달력 칸 표시용) */
  categoriesByDate: Record<IsoDate, EventCategory[]>;
}

const CATEGORY_ORDER: EventCategory[] = ["registration", "exam", "result"];

export function yearMonthOf(date: IsoDate): YearMonth {
  return date.slice(0, 7);
}

export function shiftMonth(month: YearMonth, delta: number): YearMonth {
  const [year, m] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, m - 1 + delta, 1));
  return shifted.toISOString().slice(0, 7);
}

/** 등급 필터. null이면 전체 */
/** 내 종목(즐겨찾기)이 하나라도 들어 있는 회차 묶음만. 묶음의 전체 종목은 따로 받은 색인으로 본다 */
export function filterByMembers(groups: RoundGroup[], members: RoundGroupMembers, slugs: string[]): RoundGroup[] {
  const mine = new Set(slugs);
  return groups.filter((group) => (members[group.key] ?? group.examples).some((member) => mine.has(member.slug)));
}

export function filterByGrade(groups: RoundGroup[], grade: Grade | null): RoundGroup[] {
  return grade ? groups.filter((g) => g.grades.includes(grade)) : groups;
}

function windowsOf(group: RoundGroup): AgendaItem[] {
  const tag = (category: EventCategory) => (window: ScheduleWindow) => ({ group, category, window });
  return [
    ...registrationWindows(group.round).map(tag("registration")),
    ...examWindows(group.round).map(tag("exam")),
    ...resultWindows(group.round).map(tag("result")),
  ];
}

/** 한 달 일정 목록과 날짜별 표시 */
export function buildMonthAgenda(groups: RoundGroup[], month: YearMonth): MonthAgenda {
  const range = monthRangeOf(`${month}-01`);
  const items = groups
    .flatMap(windowsOf)
    .filter(({ window }) => window.period.start <= range.end && window.period.end >= range.start)
    .sort((a, b) => a.window.period.start.localeCompare(b.window.period.start) || a.group.title.localeCompare(b.group.title, "ko"));

  const categoriesByDate: Record<IsoDate, EventCategory[]> = {};
  for (const { category, window } of items) {
    const from = window.period.start < range.start ? range.start : window.period.start;
    const to = window.period.end > range.end ? range.end : window.period.end;
    for (let date = from; date <= to; date = addDays(date, 1)) {
      const categories = (categoriesByDate[date] ??= []);
      if (!categories.includes(category)) categories.push(category);
    }
  }
  for (const categories of Object.values(categoriesByDate)) {
    categories.sort((a, b) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b));
  }
  return { items, categoriesByDate };
}

/** 일요일 시작 주 단위 달력 칸. 그달이 아닌 칸은 null */
export function monthGrid(month: YearMonth): (IsoDate | null)[][] {
  const range = monthRangeOf(`${month}-01`);
  const [year, m] = month.split("-").map(Number);
  const leadingBlanks = new Date(Date.UTC(year, m - 1, 1)).getUTCDay();

  const cells: (IsoDate | null)[] = Array(leadingBlanks).fill(null);
  for (let date = range.start; date <= range.end; date = addDays(date, 1)) cells.push(date);
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (IsoDate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
