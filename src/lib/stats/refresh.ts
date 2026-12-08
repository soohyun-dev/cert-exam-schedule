import type { Qualification } from "../data/types";
import type { ExamKind, StatsEntry, StatsSnapshot, YearCounts } from "./types";

export interface StatsFetcher {
  (kind: ExamKind, jmCd: string, baseYear: number): Promise<YearCounts[] | null>;
}

/** 기준년도 확인에 쓰는 종목. 응시자가 많아 집계가 나왔다면 반드시 값이 있다 */
export const PROBE_JM_CD = "1150"; // 전기기사
/** 몇 년 전까지 거슬러 집계된 해를 찾을지. 연초엔 작년 집계가 아직 없을 수 있다 */
const MAX_YEARS_BACK = 2;
const EXAM_KINDS: ExamKind[] = ["written", "practical"];

/**
 * 집계가 끝난 가장 최근 해. 작년부터 확인한다.
 * 이미 작년 데이터를 다 모았다면 더 새 해는 있을 수 없으니 호출하지 않는다.
 */
export async function detectTargetYear(previous: StatsSnapshot | null, thisYear: number, fetchStats: StatsFetcher): Promise<number | null> {
  if (previous?.displayYear === thisYear - 1) return thisYear - 1;
  for (let back = 1; back <= MAX_YEARS_BACK; back++) {
    const year = thisYear - back;
    if (previous?.displayYear === year) return year;
    if (await fetchStats("written", PROBE_JM_CD, year)) return year;
  }
  return null;
}

/** 기준년도로 아직 받지 않은 종목. 인기 종목을 먼저 */
export function pendingQualifications(
  previous: StatsSnapshot | null,
  qualifications: Qualification[],
  targetYear: number,
  priorityNames: readonly string[] = [],
): Qualification[] {
  const isPending = (q: Qualification) => previous?.items[q.jmCd]?.baseYear !== targetYear;
  const priority = (q: Qualification) => {
    const index = priorityNames.indexOf(q.name);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return qualifications.filter(isPending).sort((a, b) => priority(a) - priority(b));
}

export interface StatsRefreshInput {
  previous: StatsSnapshot | null;
  qualifications: Qualification[];
  targetYear: number;
  fetchStats: StatsFetcher;
  now: Date;
  /** 이번 실행의 호출 상한. 남은 종목은 다음 실행에서 이어 받는다 */
  maxCalls: number;
  priorityNames?: readonly string[];
}

export interface StatsRefreshReport {
  calls: number;
  fetched: number;
  failed: string[];
  remaining: number;
}

/** 아직 안 받은 종목을 상한까지 받는다. 실패한 종목은 예전 데이터를 그대로 둔다 */
export async function runStatsRefresh(input: StatsRefreshInput): Promise<{ snapshot: StatsSnapshot; report: StatsRefreshReport }> {
  const { previous, qualifications, targetYear, fetchStats, now, maxCalls } = input;
  const items: Record<string, StatsEntry> = { ...previous?.items };
  const pending = pendingQualifications(previous, qualifications, targetYear, input.priorityNames);
  const report: StatsRefreshReport = { calls: 0, fetched: 0, failed: [], remaining: 0 };

  for (const qualification of pending) {
    if (report.calls + EXAM_KINDS.length > maxCalls) break;
    report.calls += EXAM_KINDS.length;
    try {
      const [written, practical] = await Promise.all(EXAM_KINDS.map((kind) => fetchStats(kind, qualification.jmCd, targetYear)));
      items[qualification.jmCd] = { baseYear: targetYear, written, practical, fetchedAt: now.toISOString() };
      report.fetched++;
    } catch {
      report.failed.push(qualification.name);
    }
  }

  const current = new Set(qualifications.map((q) => q.jmCd));
  const remaining = qualifications.filter((q) => items[q.jmCd]?.baseYear !== targetYear);
  report.remaining = remaining.length;

  return {
    snapshot: {
      version: 1,
      refreshedAt: now.toISOString(),
      targetYear,
      displayYear: remaining.length === 0 ? targetYear : (previous?.displayYear ?? null),
      // 목록에서 사라진(폐지된) 종목은 정리한다
      items: Object.fromEntries(Object.entries(items).filter(([jmCd]) => current.has(jmCd))),
    },
    report,
  };
}

export function serializeStatsSnapshot(snapshot: StatsSnapshot): string {
  return `${JSON.stringify(snapshot)}\n`;
}

export function parseStatsSnapshot(text: string): StatsSnapshot {
  const snapshot = JSON.parse(text) as StatsSnapshot;
  if (snapshot.version !== 1) throw new Error(`지원하지 않는 통계 스냅샷 버전: ${snapshot.version}`);
  return snapshot;
}
