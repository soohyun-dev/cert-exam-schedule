/**
 * 일정 스냅샷 갱신 (GitHub Actions에서 매일 실행)
 *
 *   npm run snapshot            변경이 감지될 때만 전체 갱신
 *   npm run snapshot -- --force 무조건 전체 갱신
 *
 * 하루 호출 한도(1,000회)를 지키기 위해 평소에는 (구분, 연도)별 목록만 조회하고(약 8회),
 * 바뀐 (구분, 연도)만 종목별로 다시 받는다(국가기술 연도당 최대 513회, 국가전문 연도당 최대 100회).
 * 실행당 종목별 조회는 SNAPSHOT_MAX_EXAM_CALLS(기본 800)까지만 하고, 남은 건 다음 날 먼저 받는다.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchExamRounds, fetchQualifications, fetchScheduleItems } from "../src/lib/data/api";
import { POPULAR_QUALIFICATIONS } from "../src/lib/data/popular";
import {
  checkYears,
  EMPTY_HOLD_DAYS,
  holdSuddenEmpty,
  isCheckComplete,
  markChecked,
  planAll,
  refreshPlan,
  runFullRefresh,
  type RefreshFetchers,
  type RefreshPlan,
} from "../src/lib/data/refresh";
import { parseSnapshot, serializeSnapshot, type Snapshot } from "../src/lib/data/snapshot";
import { seoulYear } from "../src/lib/schedule/date";

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "snapshot.json");
/** 전체 갱신 때 종목별 조회 상한. 연도 목록 조회와 재시도 여유를 남긴 값 */
const DEFAULT_MAX_EXAM_CALLS = 800;
/** 진행 로그 간격 (종목별 조회 N회마다) */
const PROGRESS_LOG_EVERY = 50;

let examCallCount = 0;

const fetchers: RefreshFetchers = {
  qualifications: async () => (await fetchQualifications()).data,
  yearItems: async (year, category) => (await fetchScheduleItems({ year, category })).data,
  examRounds: async (year, jmCd, category) => {
    examCallCount++;
    if (examCallCount % PROGRESS_LOG_EVERY === 0) console.log(`[progress] 종목별 조회 ${examCallCount}회`);
    return (await fetchExamRounds({ year, jmCd, category })).data;
  },
};

function readPreviousSnapshot(): Snapshot | null {
  return existsSync(SNAPSHOT_PATH) ? parseSnapshot(readFileSync(SNAPSHOT_PATH, "utf8")) : null;
}

/** GitHub Actions 다음 단계로 결과 전달 */
function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

/**
 * 변경이 없어도 확인 시각을 남겨 사이트에 "매일 확인 중"을 보여준다.
 * (커밋 → 재배포가 매일 한 번 일어난다)
 */
function recordCheck(previous: Snapshot | null, checks: Parameters<typeof isCheckComplete>[0], now: Date, emptySince: Record<string, string>) {
  if (!previous || !isCheckComplete(checks)) {
    setOutput("changed", "false");
    return;
  }
  writeFileSync(SNAPSHOT_PATH, serializeSnapshot({ ...markChecked(previous, now), emptySince }));
  setOutput("changed", "true");
  setOutput("reason", "checked");
}

/** 예: "2026:schedule-changed,S:2026:new" (커밋 메시지에 남는다) */
function describePlan(plan: RefreshPlan): string {
  return [...plan].map(([key, reason]) => `${key}:${reason}`).join(",");
}

async function main() {
  const now = new Date();
  const isForced = process.argv.includes("--force");
  const previous = readPreviousSnapshot();
  const thisYear = seoulYear(now);

  const fetched = await checkYears([thisYear, thisYear + 1], fetchers);
  for (const c of fetched)
    console.log(`[check] ${c.category} ${c.year}: ${c.items ? `${c.items.length}행, digest ${c.digest}` : "조회 실패"}`);
  const { checks, emptySince } = holdSuddenEmpty(previous, fetched, now);
  for (const c of checks.filter((check) => check.isHeldEmpty))
    console.warn(`[hold] ${c.category} ${c.year}: 일정이 있던 목록이 비었습니다. ${EMPTY_HOLD_DAYS}일 동안 예전 일정을 유지합니다.`);

  const plan = isForced ? planAll(checks, "forced") : refreshPlan(previous, checks, now);
  if (plan.size === 0) {
    console.log("[skip] 변경 없음. 전체 갱신하지 않습니다.");
    recordCheck(previous, checks, now, emptySince);
    return;
  }

  const reason = describePlan(plan);
  console.log(`[refresh] 갱신 시작 (${reason})`);
  const { snapshot, report } = await runFullRefresh({
    previous,
    checks,
    plan,
    fetchers,
    now,
    maxExamCalls: Number(process.env.SNAPSHOT_MAX_EXAM_CALLS ?? DEFAULT_MAX_EXAM_CALLS),
    priorityNames: POPULAR_QUALIFICATIONS,
  });

  writeFileSync(SNAPSHOT_PATH, serializeSnapshot({ ...snapshot, emptySince }));
  if (report.usedPreviousQualifications) console.warn("[warn] 종목 목록 조회에 실패해 예전 목록을 썼습니다. 새 종목은 다음 실행에서 받습니다.");
  console.log(`[done] 종목 ${snapshot.qualifications.length}개, 종목별 조회 ${report.examCalls}회`);
  if (report.failed.length) console.warn(`[warn] 조회 실패(예전 데이터 유지) ${report.failed.length}건: ${report.failed.slice(0, 20).join(", ")}`);
  if (report.skippedByBudget.length) console.warn(`[warn] 한도로 건너뜀 ${report.skippedByBudget.length}건`);
  setOutput("changed", "true");
  setOutput("reason", reason);
}

main().catch((error) => {
  console.error("[error]", error);
  process.exit(1);
});
