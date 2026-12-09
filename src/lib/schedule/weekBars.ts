import type { IsoDate, Period } from "../data/types";

/** 달력에 막대로 그릴 기간 하나 */
export interface BarItem {
  key: string;
  label: string;
  period: Period;
}

/** 한 주 안에 놓인 막대. 열은 0(일)~6(토) */
export interface WeekBar<T extends BarItem> {
  item: T;
  startCol: number;
  span: number;
  lane: number;
  /** 지난주부터 이어짐 (왼쪽 모서리를 각지게) */
  continuesBefore: boolean;
  /** 다음 주로 이어짐 */
  continuesAfter: boolean;
}

export interface WeekLayout<T extends BarItem> {
  bars: WeekBar<T>[];
  /** 줄이 모자라 못 그린 막대 수 (열마다) */
  hiddenByCol: number[];
}

const DAYS_PER_WEEK = 7;

/**
 * 한 주(달 밖 칸은 null)에 기간 막대를 겹치지 않게 줄(lane)로 나눠 놓는다.
 * 짧은 막대를 먼저 놓는다: 몇 주씩 이어지는 접수가 위 줄을 다 차지하면 정작 놓치기 쉬운 4~5일짜리 접수가 가려지기 때문.
 * maxLanes를 넘는 막대는 열마다 개수만 센다.
 */
export function layoutWeek<T extends BarItem>(week: (IsoDate | null)[], items: T[], maxLanes: number): WeekLayout<T> {
  const hiddenByCol = Array<number>(DAYS_PER_WEEK).fill(0);
  const dates = week.filter((date): date is IsoDate => date !== null);
  if (dates.length === 0) return { bars: [], hiddenByCol };
  const first = dates[0];
  const last = dates[dates.length - 1];

  const placed = items
    .filter(({ period }) => period.start <= last && period.end >= first)
    .map((item) => {
      const startCol = week.indexOf(item.period.start < first ? first : item.period.start);
      const endCol = week.indexOf(item.period.end > last ? last : item.period.end);
      return { item, startCol, span: endCol - startCol + 1, continuesBefore: item.period.start < first, continuesAfter: item.period.end > last };
    })
    .sort((a, b) => a.span - b.span || a.startCol - b.startCol);

  const occupied = Array.from({ length: maxLanes }, () => Array<boolean>(DAYS_PER_WEEK).fill(false));
  const bars: WeekBar<T>[] = [];
  for (const bar of placed) {
    const cols = Array.from({ length: bar.span }, (_, offset) => bar.startCol + offset);
    const lane = occupied.findIndex((laneCols) => cols.every((col) => !laneCols[col]));
    if (lane === -1) {
      for (const col of cols) hiddenByCol[col]++;
      continue;
    }
    for (const col of cols) occupied[lane][col] = true;
    bars.push({ ...bar, lane });
  }
  return { bars: bars.sort((a, b) => a.lane - b.lane || a.startCol - b.startCol), hiddenByCol };
}

/** 이름과 기간이 같은 막대(예: 공인중개사 1차·2차 동시 접수)는 하나만 */
export function uniqueBars<T extends BarItem>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter(({ label, period }) => {
    const signature = `${label}|${period.start}|${period.end}`;
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
}
