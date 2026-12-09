/**
 * 응시자 통계 스냅샷 갱신 (GitHub Actions에서 매일 실행)
 *
 *   npm run stats
 *
 * 통계는 1년에 한 번 확정된다. 집계가 끝난 가장 최근 해를 기준으로 전 종목(약 513개 × 필기·실기)을 받는데,
 * 하루 호출 한도를 넘지 않게 실행마다 상한까지만 받고 다음 날 이어 받는다.
 * 다 받은 뒤에는 새 해 집계가 나올 때까지 호출하지 않는다(작년분을 다 모았으면 0회).
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchExamStats } from "../src/lib/data/api";
import { POPULAR_QUALIFICATIONS } from "../src/lib/data/popular";
import { parseSnapshot } from "../src/lib/data/snapshot";
import { categoryOf } from "../src/lib/data/types";
import { createRateLimiter } from "../src/lib/http/rateLimiter";
import { seoulYear } from "../src/lib/schedule/date";
import { detectTargetYear, parseStatsSnapshot, runStatsRefresh, serializeStatsSnapshot, type StatsFetcher } from "../src/lib/stats/refresh";
import type { StatsSnapshot } from "../src/lib/stats/types";

const SCHEDULE_SNAPSHOT_PATH = path.join(process.cwd(), "data", "snapshot.json");
const STATS_PATH = path.join(process.cwd(), "data", "stats.json");
/** 한 번 실행의 호출 상한. 개발계정 하루 한도(1,000회)에 확인·재시도 여유를 남긴 값 */
const DEFAULT_MAX_CALLS = 900;
/** 통계 API(openapi.q-net.or.kr)는 분당 제한이 문서에 없어 보수적으로 1초 간격 */
const statsLimiter = createRateLimiter({
  maxConcurrent: 2,
  minIntervalMs: 1_000,
});

const fetchStats: StatsFetcher = (kind, jmCd, baseYear) => fetchExamStats({ kind, jmCd, baseYear }, { limiter: statsLimiter });

function readPrevious(): StatsSnapshot | null {
  return existsSync(STATS_PATH) ? parseStatsSnapshot(readFileSync(STATS_PATH, "utf8")) : null;
}

function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function main() {
  const now = new Date();
  const previous = readPrevious();
  // 응시자 통계 API는 국가기술자격만 다룬다 (국가전문자격은 조회해도 빈 응답이라 호출만 낭비)
  const qualifications = parseSnapshot(readFileSync(SCHEDULE_SNAPSHOT_PATH, "utf8")).qualifications.filter(
    (q) => categoryOf(q.grade) === "T",
  );

  const targetYear = await detectTargetYear(previous, seoulYear(now), fetchStats);
  if (!targetYear) {
    console.log("[skip] 집계된 통계가 없습니다.");
    setOutput("changed", "false");
    return;
  }

  const { snapshot, report } = await runStatsRefresh({
    previous,
    qualifications,
    targetYear,
    fetchStats,
    now,
    maxCalls: Number(process.env.STATS_MAX_CALLS ?? DEFAULT_MAX_CALLS),
    priorityNames: POPULAR_QUALIFICATIONS,
  });

  if (report.calls === 0) {
    console.log(`[skip] ${targetYear}년 통계를 이미 모두 받았습니다.`);
    setOutput("changed", "false");
    return;
  }

  writeFileSync(STATS_PATH, serializeStatsSnapshot(snapshot));
  console.log(`[done] 기준년도 ${targetYear}: ${report.fetched}종목 받음(${report.calls}회), 남은 종목 ${report.remaining}, 표시 연도 ${snapshot.displayYear}`);
  if (report.failed.length) console.warn(`[warn] 실패 ${report.failed.length}건: ${report.failed.slice(0, 20).join(", ")}`);
  setOutput("changed", "true");
}

main().catch((error) => {
  console.error("[error]", error);
  process.exit(1);
});
