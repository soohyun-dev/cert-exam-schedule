import { createHash } from "node:crypto";
import type { RawScheduleItem } from "./schedule";
import { announcedGradeOf, getEntry, SNAPSHOT_VERSION, type AnnouncedGrade, type ScheduleEntry, type Snapshot } from "./snapshot";
import type { ExamRound, Qualification } from "./types";

/** 목록에 드러나지 않는 종목별 변경을 잡기 위해, 변경이 없어도 이 주기로 전체 갱신 */
export const FULL_REFRESH_INTERVAL_DAYS = 7;
const DAY_MS = 86_400_000;

export interface RefreshFetchers {
  qualifications(): Promise<Qualification[]>;
  /** 연도 전체 일정 목록 (종목 필터 없음, 몇 번의 호출) */
  yearItems(year: number): Promise<RawScheduleItem[]>;
  /** 종목별 일정 (호출 1번 이상) */
  examRounds(year: number, jmCd: string): Promise<ExamRound[]>;
}

export interface YearCheck {
  year: number;
  /** 목록 조회 실패 시 null */
  items: RawScheduleItem[] | null;
  digest: string | null;
}

/* ---------- 1단계: 매일 가벼운 확인 ---------- */

export async function checkYears(years: number[], fetchers: RefreshFetchers): Promise<YearCheck[]> {
  return Promise.all(
    years.map(async (year) => {
      try {
        const items = await fetchers.yearItems(year);
        return { year, items, digest: digestOf(items) };
      } catch {
        return { year, items: null, digest: null };
      }
    }),
  );
}

/** 행 순서와 무관한 지문 */
export function digestOf(items: RawScheduleItem[]): string {
  const rows = items.map((item) => JSON.stringify(item, Object.keys(item).sort())).sort();
  return createHash("sha256").update(rows.join("\n")).digest("hex").slice(0, 16);
}

export type RefreshReason = "no-snapshot" | "year-changed" | "schedule-changed" | "incomplete" | "interval-elapsed";

/** 전체 갱신이 필요하면 이유를, 아니면 null */
export function fullRefreshReason(previous: Snapshot | null, checks: YearCheck[], now: Date): RefreshReason | null {
  if (!previous) return "no-snapshot";
  if (previous.years.join() !== checks.map((c) => c.year).join()) return "year-changed";

  const isChanged = checks.some((c) => c.digest !== null && c.digest !== previous.yearDigests[String(c.year)]);
  if (isChanged) return "schedule-changed";
  if (hasIncompleteEntries(previous)) return "incomplete";

  const daysSinceRefresh = (now.getTime() - Date.parse(previous.refreshedAt)) / DAY_MS;
  if (daysSinceRefresh >= FULL_REFRESH_INTERVAL_DAYS) return "interval-elapsed";
  return null;
}

/** 지난 갱신에서 실패·한도 초과로 예전 데이터나 빈 데이터로 남은 항목이 있는지 */
function hasIncompleteEntries(snapshot: Snapshot): boolean {
  return Object.values(snapshot.schedules).some((byYear) =>
    Object.values(byYear).some((entry) => entry.unavailable || entry.fetchedAt !== undefined),
  );
}

/** 모든 연도 목록을 받아 왔는지 (하나라도 실패하면 "확인했다"고 기록하지 않는다) */
export function isCheckComplete(checks: YearCheck[]): boolean {
  return checks.every((c) => c.items !== null);
}

/** 변경이 없을 때: 데이터는 그대로 두고 확인 시각만 바꾼다 */
export function markChecked(snapshot: Snapshot, now: Date): Snapshot {
  return { ...snapshot, checkedAt: now.toISOString() };
}

/* ---------- 2단계: 전체 갱신 ---------- */

export interface FullRefreshOptions {
  previous: Snapshot | null;
  checks: YearCheck[];
  fetchers: RefreshFetchers;
  now: Date;
  /** 종목별 조회 최대 횟수 (일일 한도 보호). 넘으면 나머지는 예전 데이터 유지 */
  maxExamCalls: number;
  /** 먼저 갱신할 종목명 (한도에 걸려도 인기 종목은 최신으로) */
  priorityNames?: string[];
}

export interface FullRefreshReport {
  examCalls: number;
  /** 조회 실패로 예전 데이터를 유지한 (종목, 연도) */
  failed: string[];
  /** 한도 때문에 조회하지 못한 (종목, 연도) */
  skippedByBudget: string[];
}

export async function runFullRefresh(options: FullRefreshOptions): Promise<{ snapshot: Snapshot; report: FullRefreshReport }> {
  const { previous, checks, fetchers, now } = options;
  const refreshedAt = now.toISOString();
  const qualifications = await fetchQualificationsOrPrevious(fetchers, previous);
  const ordered = orderByPriority(qualifications, options.priorityNames ?? []);
  const report: FullRefreshReport = { examCalls: 0, failed: [], skippedByBudget: [] };
  const schedules: Snapshot["schedules"] = {};

  for (const check of checks) {
    const announced = check.items ? announcedGrades(check.items) : null;
    for (const qualification of ordered) {
      const entry = await refreshEntry({ qualification, check, announced, options, report, refreshedAt });
      (schedules[qualification.jmCd] ??= {})[String(check.year)] = entry;
    }
  }

  return {
    snapshot: {
      version: SNAPSHOT_VERSION,
      refreshedAt,
      checkedAt: isCheckComplete(checks) ? refreshedAt : previous?.checkedAt,
      years: checks.map((c) => c.year),
      yearDigests: Object.fromEntries(
        checks.map((c) => [String(c.year), c.digest ?? previous?.yearDigests[String(c.year)] ?? ""]),
      ),
      qualifications,
      schedules,
    },
    report,
  };
}

async function fetchQualificationsOrPrevious(fetchers: RefreshFetchers, previous: Snapshot | null) {
  try {
    return await fetchers.qualifications();
  } catch (error) {
    if (previous) return previous.qualifications;
    throw error;
  }
}

function orderByPriority(qualifications: Qualification[], priorityNames: string[]): Qualification[] {
  const rank = (q: Qualification) => {
    const index = priorityNames.indexOf(q.name);
    return index === -1 ? priorityNames.length : index;
  };
  return [...qualifications].sort((a, b) => rank(a) - rank(b));
}

/** description "국가기술자격 기사 (2026년도 제1회)"에서 공고된 등급을 모은다 */
export function announcedGrades(items: RawScheduleItem[]): Set<string> {
  const grades = new Set<string>();
  for (const item of items) {
    const match = /국가기술자격\s+(\S+)/.exec(item.description ?? "");
    if (match) grades.add(match[1]);
  }
  return grades;
}

interface RefreshEntryContext {
  qualification: Qualification;
  check: YearCheck;
  announced: Set<string> | null;
  options: FullRefreshOptions;
  report: FullRefreshReport;
  refreshedAt: string;
}

async function refreshEntry(ctx: RefreshEntryContext): Promise<ScheduleEntry> {
  const { qualification, check, announced, options, report } = ctx;
  const key = `${qualification.name}(${qualification.jmCd}) ${check.year}`;
  const keepPrevious = () => previousEntry(options.previous, qualification.jmCd, check.year);

  // 연도 목록 조회에 실패하면 그 연도는 조회하지 않고 예전 데이터 유지
  if (!announced) return keepPrevious();

  // 그해 이 등급 일정이 아직 공고되지 않았으면 조회할 필요가 없다
  const grade: AnnouncedGrade = announcedGradeOf(qualification.grade);
  if (!announced.has(grade)) return { rounds: [] };

  if (report.examCalls >= options.maxExamCalls) {
    report.skippedByBudget.push(key);
    return keepPrevious();
  }

  report.examCalls++;
  try {
    return { rounds: await options.fetchers.examRounds(check.year, qualification.jmCd) };
  } catch {
    report.failed.push(key);
    return keepPrevious();
  }
}

/** 예전 데이터를 유지하며 그 데이터를 받은 시각을 남긴다. 예전 데이터도 없으면 unavailable */
function previousEntry(previous: Snapshot | null, jmCd: string, year: number): ScheduleEntry {
  const entry = getEntry(previous, jmCd, year);
  if (!entry || !previous) return { rounds: [], unavailable: true };
  return { ...entry, fetchedAt: entry.fetchedAt ?? previous.refreshedAt };
}
