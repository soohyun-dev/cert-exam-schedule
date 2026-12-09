import type { YearCounts } from "./types";
import { passRate } from "./ranking";

export interface HistoryYear {
  year: number;
  written: YearCounts | null;
  practical: YearCounts | null;
}

export interface TrendPoint {
  year: number;
  /** 응시자 수 (필기가 있으면 필기, 없으면 실기). 시행하지 않은 해는 null */
  examinees: number | null;
  writtenRate: number | null;
  /** 최종(실기) 합격률 */
  practicalRate: number | null;
}

export interface Trend {
  /** 응시자 기준: 필기가 한 번이라도 있으면 필기 */
  basis: "필기" | "실기";
  points: TrendPoint[];
}

const positive = (value: number | undefined) => (value && value > 0 ? value : null);

/** 연도별 응시자·합격률 추이. 순위표와 같은 기준(필기 우선)으로 센다 */
export function buildTrend(history: HistoryYear[]): Trend {
  const hasWritten = history.some((h) => (h.written?.examinees ?? 0) > 0);
  return {
    basis: hasWritten ? "필기" : "실기",
    points: history.map(({ year, written, practical }) => ({
      year,
      examinees: positive(hasWritten ? written?.examinees : practical?.examinees),
      writtenRate: passRate(written),
      practicalRate: passRate(practical),
    })),
  };
}

const NICE_STEPS = [1, 2, 2.5, 5, 10];

/** 0부터 max를 덮는 깔끔한 눈금 (예: 0, 20,000, 40,000, …). 눈금 수는 대략 targetCount */
export function niceTicks(max: number, targetCount = 4): number[] {
  if (max <= 0) return [0];
  const rough = max / targetCount;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = (NICE_STEPS.find((s) => s * magnitude >= rough) ?? 10) * magnitude;
  const ticks: number[] = [];
  for (let value = 0; value < max + step; value += step) ticks.push(value);
  return ticks;
}

const COMPACT = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });

/** 축 눈금용: 10,000 미만은 그대로, 이상은 '2만'처럼 */
export function formatTick(value: number): string {
  return value < 10_000 ? value.toLocaleString("ko-KR") : COMPACT.format(value);
}
