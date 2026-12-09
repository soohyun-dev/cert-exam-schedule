/**
 * 일정 스냅샷 갱신 (GitHub Actions에서 매일 실행)
 *
 *   npm run snapshot            변경이 감지될 때만 전체 갱신
 *   npm run snapshot -- --force 무조건 전체 갱신
 *
 * 하루 호출 한도(1,000회)를 지키기 위해 평소에는 연도 목록만 조회하고(약 4회),
 * 전체 갱신(약 600회)은 변경·연도 전환·7일 경과 때만 한다.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchExamRounds, fetchQualifications, fetchScheduleItems } from "../src/lib/data/api";
import { POPULAR_QUALIFICATIONS } from "../src/lib/data/popular";
import { checkYears, fullRefreshReason, isCheckComplete, markChecked, runFullRefresh, type RefreshFetchers } from "../src/lib/data/refresh";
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
  yearItems: async (year) => (await fetchScheduleItems({ year })).data,
  examRounds: async (year, jmCd) => {
    examCallCount++;
    if (examCallCount % PROGRESS_LOG_EVERY === 0) console.log(`[progress] 종목별 조회 ${examCallCount}회`);
    return (await fetchExamRounds({ year, jmCd })).data;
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
function recordCheck(previous: Snapshot | null, checks: Parameters<typeof isCheckComplete>[0], now: Date) {
  if (!previous || !isCheckComplete(checks)) {
    setOutput("changed", "false");
    return;
  }
  writeFileSync(SNAPSHOT_PATH, serializeSnapshot(markChecked(previous, now)));
  setOutput("changed", "true");
  setOutput("reason", "checked");
}

async function main() {
  const now = new Date();
  const isForced = process.argv.includes("--force");
  const previous = readPreviousSnapshot();
  const thisYear = seoulYear(now);

  const checks = await checkYears([thisYear, thisYear + 1], fetchers);
  for (const c of checks) console.log(`[check] ${c.year}: ${c.items ? `${c.items.length}행, digest ${c.digest}` : "조회 실패"}`);

  const reason = isForced ? "forced" : fullRefreshReason(previous, checks, now);
  if (!reason) {
    console.log("[skip] 변경 없음. 전체 갱신하지 않습니다.");
    recordCheck(previous, checks, now);
    return;
  }

  console.log(`[refresh] 전체 갱신 시작 (이유: ${reason})`);
  const { snapshot, report } = await runFullRefresh({
    previous,
    checks,
    fetchers,
    now,
    maxExamCalls: Number(process.env.SNAPSHOT_MAX_EXAM_CALLS ?? DEFAULT_MAX_EXAM_CALLS),
    priorityNames: POPULAR_QUALIFICATIONS,
  });

  writeFileSync(SNAPSHOT_PATH, serializeSnapshot(snapshot));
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
