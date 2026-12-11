/**
 * 시험장 갱신 (GitHub Actions에서 매일 실행하지만 7일마다만 호출, 지사 25곳 × 1회)
 *
 *   npm run sites
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { EXAM_AREA_BRANCH_CODES, fetchExamAreas } from "../src/lib/data/api";
import { createRateLimiter } from "../src/lib/http/rateLimiter";
import { cleanSites, parseSitesSnapshot, type SiteRow, type SitesSnapshot } from "../src/lib/sites/sites";

const SITES_PATH = path.join(process.cwd(), "data", "exam-sites.json");
/** 시험장은 자주 바뀌지 않아 주 1회 (3차 기획안) */
const REFRESH_INTERVAL_DAYS = 7;
const DAY_MS = 86_400_000;
/** 정리 뒤 이보다 적으면 응답이 이상한 것으로 보고 예전 파일을 지킨다 (2026-12-11 약 700곳) */
const MIN_SITES = 300;
const limiter = createRateLimiter({ maxConcurrent: 1, minIntervalMs: 1_000 });

function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function main() {
  const previous = existsSync(SITES_PATH) ? parseSitesSnapshot(readFileSync(SITES_PATH, "utf8")) : null;
  const isFresh = previous && Date.now() - Date.parse(previous.fetchedAt) < REFRESH_INTERVAL_DAYS * DAY_MS;
  if (isFresh && !process.argv.includes("--force")) {
    console.log(`[skip] 시험장 ${REFRESH_INTERVAL_DAYS}일 안에 받음`);
    setOutput("changed", "false");
    return;
  }
  const rows: SiteRow[] = [];
  for (const branchCode of EXAM_AREA_BRANCH_CODES) rows.push(...(await fetchExamAreas(branchCode, { limiter })));
  const sites = cleanSites(rows);
  if (sites.length < MIN_SITES) throw new Error(`시험장이 ${sites.length}곳뿐이라 예전 파일 유지`);
  const snapshot: SitesSnapshot = { version: 1, fetchedAt: new Date().toISOString(), sites };
  writeFileSync(SITES_PATH, `${JSON.stringify(snapshot)}\n`);
  console.log(`[ok] 원본 ${rows.length}행 → 시험장 ${sites.length}곳`);
  setOutput("changed", "true");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
