/** 한 해의 필기 또는 실기 인원 */
export interface YearCounts {
  year: number;
  received: number;
  examinees: number;
  passed: number;
}

export type ExamKind = "written" | "practical";

/** 한 종목의 통계. null은 API가 빈 응답을 준 경우(신설 종목 등) */
export interface StatsEntry {
  /** 조회한 기준년도. 시리즈는 기준년도부터 4년 전까지 */
  baseYear: number;
  written: YearCounts[] | null;
  practical: YearCounts[] | null;
  fetchedAt: string;
}

export interface StatsSnapshot {
  version: 1;
  refreshedAt: string;
  /** 지금 수집 중인 기준년도 (집계가 끝난 가장 최근 해) */
  targetYear: number;
  /** 전 종목 수집을 마쳐 화면에 보여줄 해. 첫 수집이 끝나기 전엔 null */
  displayYear: number | null;
  items: Record<string, StatsEntry>;
}
