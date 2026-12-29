import { createHash } from "node:crypto";
import type { RawScheduleItem } from "./schedule";
import { announcedGradeOf, getEntry, SNAPSHOT_VERSION, type ScheduleEntry, type Snapshot } from "./snapshot";
import { categoryOf, type ExamRound, type Qualification, type QualificationCategory } from "./types";

/** 목록에 드러나지 않는 종목별 변경을 잡기 위해, 변경이 없어도 이 주기로 그 (구분, 연도)를 다시 받는다 */
export const FULL_REFRESH_INTERVAL_DAYS = 7;
const DAY_MS = 86_400_000;
/** 매일 확인하는 자격 구분: 국가기술(T), 국가전문(S) */
export const CATEGORIES: QualificationCategory[] = ["T", "S"];

export interface RefreshFetchers {
  qualifications(): Promise<Qualification[]>;
  /** 연도·구분 전체 일정 목록 (종목 필터 없음, 몇 번의 호출) */
  yearItems(year: number, category: QualificationCategory): Promise<RawScheduleItem[]>;
  /** 종목별 일정 (호출 1번 이상) */
  examRounds(year: number, jmCd: string, category: QualificationCategory): Promise<ExamRound[]>;
}

export interface YearCheck {
  category: QualificationCategory;
  year: number;
  /** 목록 조회 실패 시 null */
  items: RawScheduleItem[] | null;
  digest: string | null;
  /** 일정이 있던 목록이 갑자기 비어 예전 일정을 유지하는 중 (digest는 예전 지문) */
  isHeldEmpty?: true;
}

/** 스냅샷의 지문·갱신 시각 키. 국가기술자격은 예전 스냅샷과 같은 "2026", 국가전문자격은 "S:2026" */
export function pairKey(category: QualificationCategory, year: number): string {
  return category === "T" ? String(year) : `${category}:${year}`;
}

const keyOf = (check: Pick<YearCheck, "category" | "year">) => pairKey(check.category, check.year);

/* ---------- 1단계: 매일 가벼운 확인 ---------- */

export async function checkYears(years: number[], fetchers: RefreshFetchers, categories = CATEGORIES): Promise<YearCheck[]> {
  const pairs = categories.flatMap((category) => years.map((year) => ({ category, year })));
  return Promise.all(
    pairs.map(async ({ category, year }) => {
      try {
        const items = await fetchers.yearItems(year, category);
        return { category, year, items, digest: digestOf(items) };
      } catch {
        return { category, year, items: null, digest: null };
      }
    }),
  );
}

/** 행 순서와 무관한 지문 */
export function digestOf(items: RawScheduleItem[]): string {
  const rows = items.map((item) => JSON.stringify(item, Object.keys(item).sort())).sort();
  return createHash("sha256").update(rows.join("\n")).digest("hex").slice(0, 16);
}

/**
 * 일정이 있던 (구분, 연도)의 목록이 갑자기 0건이 되면 이 기간 동안은 지우지 않고 예전 일정을 유지한다.
 * API가 잠깐 빈 목록을 돌려준 날 회차가 통째로 사라지지 않게 한다(2026-12-29 2027 기술사 141회가 하루 만에 빠진 일).
 * 이 기간 내내 비어 있으면 그때 실제로 빠진 것으로 보고 반영한다.
 */
export const EMPTY_HOLD_DAYS = 3;
const EMPTY_DIGEST = digestOf([]);

export interface HeldChecks {
  checks: YearCheck[];
  /** 스냅샷에 남길 "비기 시작한 시각" (유지 중인 (구분, 연도)만) */
  emptySince: Record<string, string>;
}

export function holdSuddenEmpty(previous: Snapshot | null, checks: YearCheck[], now: Date): HeldChecks {
  const emptySince: Record<string, string> = {};
  const held = checks.map((check): YearCheck => {
    const key = keyOf(check);
    const since = previous?.emptySince?.[key];
    // 목록 조회 실패: 판단을 미루고 기록만 이어 간다
    if (check.items === null) {
      if (since) emptySince[key] = since;
      return check;
    }
    const previousDigest = previous?.yearDigests[key];
    const wasFilled = previousDigest !== undefined && previousDigest !== EMPTY_DIGEST;
    if (check.items.length > 0 || !wasFilled) return check;
    const startedAt = since ?? now.toISOString();
    if ((now.getTime() - Date.parse(startedAt)) / DAY_MS >= EMPTY_HOLD_DAYS) return check;
    emptySince[key] = startedAt;
    return { ...check, digest: previousDigest, isHeldEmpty: true };
  });
  return { checks: held, emptySince };
}

export type RefreshReason = "no-snapshot" | "new" | "schedule-changed" | "incomplete" | "interval-elapsed" | "forced";

/** 다시 받을 (구분, 연도)와 그 이유. 바뀐 곳만 받아 하루 호출 한도를 아낀다 */
export type RefreshPlan = Map<string, RefreshReason>;

/** 모든 (구분, 연도)를 같은 이유로 */
export function planAll(checks: YearCheck[], reason: RefreshReason): RefreshPlan {
  return new Map(checks.map((c) => [keyOf(c), reason]));
}

export function refreshPlan(previous: Snapshot | null, checks: YearCheck[], now: Date): RefreshPlan {
  if (!previous) return planAll(checks, "no-snapshot");
  const plan: RefreshPlan = new Map();
  for (const check of checks) {
    const reason = pairReason(previous, check, now);
    if (reason) plan.set(keyOf(check), reason);
  }
  return plan;
}

function pairReason(previous: Snapshot, check: YearCheck, now: Date): RefreshReason | null {
  // 목록 조회에 실패하면 변경 여부를 알 수 없으니 예전 데이터를 그대로 둔다
  if (check.digest === null) return null;
  // 갑자기 빈 목록: 예전 일정을 그대로 둔다
  if (check.isHeldEmpty) return null;
  const key = keyOf(check);
  const previousDigest = previous.yearDigests[key];
  if (previousDigest === undefined) return "new";
  if (check.digest !== previousDigest) return "schedule-changed";
  if (hasIncompleteEntries(previous, check)) return "incomplete";

  const refreshedAt = previous.pairRefreshedAt?.[key] ?? previous.refreshedAt;
  if ((now.getTime() - Date.parse(refreshedAt)) / DAY_MS >= FULL_REFRESH_INTERVAL_DAYS) return "interval-elapsed";
  return null;
}

/** 지난 갱신에서 실패·한도 초과로 예전 데이터나 빈 데이터로 남은 항목이 이 (구분, 연도)에 있는지 */
function hasIncompleteEntries(snapshot: Snapshot, check: YearCheck): boolean {
  return snapshot.qualifications
    .filter((q) => categoryOf(q.grade) === check.category)
    .some((q) => isIncomplete(getEntry(snapshot, q.jmCd, check.year)));
}

const isIncomplete = (entry: ScheduleEntry | undefined) =>
  entry !== undefined && (entry.unavailable === true || entry.fetchedAt !== undefined);

/** 모든 (구분, 연도) 목록을 받아 왔는지 (하나라도 실패하면 "확인했다"고 기록하지 않는다) */
export function isCheckComplete(checks: YearCheck[]): boolean {
  return checks.every((c) => c.items !== null);
}

/** 변경이 없을 때: 데이터는 그대로 두고 확인 시각만 바꾼다 */
export function markChecked(snapshot: Snapshot, now: Date): Snapshot {
  return { ...snapshot, checkedAt: now.toISOString() };
}

/* ---------- 2단계: 바뀐 (구분, 연도)만 다시 받기 ---------- */

/**
 * 확인 대상(올해·내년)보다 이전 해를 몇 년까지 남길지. 지난해 일정은 끝나서 바뀌지 않으므로 API로 다시 받지 않고
 * 예전 스냅샷에서 그대로 옮긴다(호출 0회). "2026 기사 시험일정"처럼 이미 색인된 지난해 페이지가 새해에 사라지지 않게 한다.
 */
export const ARCHIVED_PAST_YEARS = 1;

/** 예전 스냅샷에서 그대로 옮길 지난해들 (확인 대상 해 바로 앞, 예전 스냅샷에 있던 해만) */
export function archivedYears(previous: Snapshot | null, checkedYears: number[]): number[] {
  if (!previous || checkedYears.length === 0) return [];
  const firstChecked = Math.min(...checkedYears);
  return previous.years.filter((year) => year < firstChecked && year >= firstChecked - ARCHIVED_PAST_YEARS);
}

/** 지난해 일정을 예전 스냅샷에서 옮긴다. 지금 종목 목록에 있는 종목만 */
function carryOverArchived(previous: Snapshot, years: number[], qualifications: Qualification[], schedules: Snapshot["schedules"]): void {
  for (const { jmCd } of qualifications) {
    for (const year of years) {
      const entry = getEntry(previous, jmCd, year);
      if (entry) (schedules[jmCd] ??= {})[String(year)] = entry;
    }
  }
}

/** 옮긴 지난해의 지문·갱신 시각 키 (예: "2026", "S:2026") */
const isArchivedKey = (key: string, years: number[]) => years.some((year) => key === String(year) || key.endsWith(`:${year}`));

export interface FullRefreshOptions {
  previous: Snapshot | null;
  checks: YearCheck[];
  fetchers: RefreshFetchers;
  now: Date;
  /** 다시 받을 (구분, 연도). 없으면 전부 */
  plan?: RefreshPlan;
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
  /** 종목 목록 조회에 실패해 예전 목록을 썼는지 */
  usedPreviousQualifications: boolean;
}

export async function runFullRefresh(options: FullRefreshOptions): Promise<{ snapshot: Snapshot; report: FullRefreshReport }> {
  const { previous, checks, fetchers, now } = options;
  const plan = options.plan ?? planAll(checks, "forced");
  const refreshedAt = now.toISOString();
  const { qualifications, isPrevious } = await fetchQualificationsOrPrevious(fetchers, previous);
  const ordered = orderForRefresh(qualifications, options.priorityNames ?? [], previous, checks);
  const report: FullRefreshReport = {
    examCalls: 0,
    failed: [],
    skippedByBudget: [],
    usedPreviousQualifications: isPrevious,
  };
  const schedules: Snapshot["schedules"] = {};

  for (const qualification of ordered) {
    for (const check of checks.filter((c) => c.category === categoryOf(qualification.grade))) {
      const isPlanned = plan.has(keyOf(check));
      const entry = await refreshEntry({
        qualification,
        check,
        isPlanned,
        options,
        report,
      });
      (schedules[qualification.jmCd] ??= {})[String(check.year)] = entry;
    }
  }

  // 그 구분의 종목이 하나도 없으면(예: 종목 목록 조회 실패로 예전 목록을 써서 새 구분이 빠짐) 받은 게 없으니
  // 지문·갱신 시각을 기록하지 않는다 → 다음 실행에서 다시 계획된다
  const hasQualificationsOf = (check: YearCheck) => qualifications.some((q) => categoryOf(q.grade) === check.category);
  const recordableChecks = checks.map((c) => (hasQualificationsOf(c) ? c : { ...c, items: null, digest: null }));

  const archived = archivedYears(previous, checks.map((c) => c.year));
  if (previous) carryOverArchived(previous, archived, qualifications, schedules);
  const archivedRecords = (record: Record<string, string> | undefined) =>
    Object.fromEntries(Object.entries(record ?? {}).filter(([key]) => isArchivedKey(key, archived)));

  return {
    snapshot: {
      version: SNAPSHOT_VERSION,
      refreshedAt,
      checkedAt: isCheckComplete(checks) ? refreshedAt : previous?.checkedAt,
      pairRefreshedAt: { ...archivedRecords(previous?.pairRefreshedAt), ...nextPairRefreshedAt(previous, recordableChecks, plan, refreshedAt) },
      years: [...new Set([...archived, ...checks.map((c) => c.year)])].sort(),
      yearDigests: {
        ...archivedRecords(previous?.yearDigests),
        ...Object.fromEntries(recordableChecks.map((c) => [keyOf(c), c.digest ?? previous?.yearDigests[keyOf(c)] ?? ""])),
      },
      qualifications,
      schedules,
    },
    report,
  };
}

/** 이번에 다시 받은 (구분, 연도)만 시각을 새로 쓰고, 나머지는 예전 시각 유지 */
function nextPairRefreshedAt(
  previous: Snapshot | null,
  checks: YearCheck[],
  plan: RefreshPlan,
  refreshedAt: string,
): Record<string, string> {
  return Object.fromEntries(
    checks.map((c) => {
      const key = keyOf(c);
      const wasRefreshed = plan.has(key) && c.items !== null;
      return [key, wasRefreshed ? refreshedAt : (previous?.pairRefreshedAt?.[key] ?? previous?.refreshedAt ?? refreshedAt)];
    }),
  );
}

async function fetchQualificationsOrPrevious(
  fetchers: RefreshFetchers,
  previous: Snapshot | null,
): Promise<{ qualifications: Qualification[]; isPrevious: boolean }> {
  try {
    return { qualifications: await fetchers.qualifications(), isPrevious: false };
  } catch (error) {
    if (previous) return { qualifications: previous.qualifications, isPrevious: true };
    throw error;
  }
}

/**
 * 조회 순서: 인기 종목 → 지난번에 못 받은 종목(실패·한도 초과·새 종목) → 나머지.
 * 한도에 걸려 밀린 종목이 다음 날 먼저 받아지도록 해서, 매번 같은 종목만 밀리지 않게 한다.
 */
function orderForRefresh(
  qualifications: Qualification[],
  priorityNames: string[],
  previous: Snapshot | null,
  checks: YearCheck[],
): Qualification[] {
  const priority = (q: Qualification) => {
    const index = priorityNames.indexOf(q.name);
    return index === -1 ? priorityNames.length : index;
  };
  const isStale = (q: Qualification) =>
    checks.some(
      (c) =>
        c.category === categoryOf(q.grade) &&
        (getEntry(previous, q.jmCd, c.year) === undefined || isIncomplete(getEntry(previous, q.jmCd, c.year))),
    );
  return [...qualifications].sort((a, b) => priority(a) - priority(b) || Number(isStale(b)) - Number(isStale(a)));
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

/**
 * 그해 이 종목 일정이 공고됐을 수 있는지.
 * 국가기술자격은 목록에 등급이 나와 판단할 수 있고, 국가전문자격은 종목명이 없어 목록이 비어 있지 않으면 모두 조회한다.
 */
function isPossiblyAnnounced(qualification: Qualification, items: RawScheduleItem[]): boolean {
  if (categoryOf(qualification.grade) === "S") return items.length > 0;
  return announcedGrades(items).has(announcedGradeOf(qualification.grade));
}

interface RefreshEntryContext {
  qualification: Qualification;
  check: YearCheck;
  isPlanned: boolean;
  options: FullRefreshOptions;
  report: FullRefreshReport;
}

async function refreshEntry(ctx: RefreshEntryContext): Promise<ScheduleEntry> {
  const { qualification, check, isPlanned, options, report } = ctx;
  const key = `${qualification.name}(${qualification.jmCd}) ${check.year}`;
  const existing = getEntry(options.previous, qualification.jmCd, check.year);
  const keepPrevious = () => previousEntry(options.previous, qualification.jmCd, check.year);

  // 연도 목록 조회에 실패하면 그 연도는 조회하지 않고 예전 데이터 유지
  if (!check.items) return keepPrevious();
  // 바뀌지 않은 (구분, 연도)는 그대로 둔다. 단, 새로 생긴 종목은 받아 온다
  if (!isPlanned && existing) return existing;
  // 그해 이 종목 일정이 공고되지 않았으면 조회할 필요가 없다
  if (!isPossiblyAnnounced(qualification, check.items)) return { rounds: [] };

  if (report.examCalls >= options.maxExamCalls) {
    report.skippedByBudget.push(key);
    return keepPrevious();
  }

  report.examCalls++;
  try {
    return {
      rounds: await options.fetchers.examRounds(check.year, qualification.jmCd, check.category),
    };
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
