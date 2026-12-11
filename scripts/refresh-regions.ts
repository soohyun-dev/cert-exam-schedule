/**
 * 거주지별 접수자 갱신 (GitHub Actions에서 매일 실행하지만, 응시자 통계의 표시 연도가 바뀔 때만 호출)
 *
 *   npm run regions
 *
 * 이 API는 개발계정 월 1,000회라 1년에 한 번(약 160회)만 받는다. 이미 그해를 받았으면 0회.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchResidencePage, RESIDENCE_PAGE_SIZE } from "../src/lib/data/api";
import { parseSnapshot } from "../src/lib/data/snapshot";
import { PROFESSIONAL_GRADE } from "../src/lib/data/types";
import { createRateLimiter } from "../src/lib/http/rateLimiter";
import { aggregateByName, parseRegionsSnapshot, RESIDENCE_GRADE_CODES, type RegionsSnapshot, type ResidenceRow } from "../src/lib/regions/regions";
import { parseStatsSnapshot } from "../src/lib/stats/refresh";

const DATA_DIR = path.join(process.cwd(), "data");
const REGIONS_PATH = path.join(DATA_DIR, "regions.json");
/** 한 등급이 이보다 많은 페이지면 응답이 이상한 것으로 보고 멈춘다(호출 한도 보호, 2025 기사 약 71쪽) */
const MAX_PAGES_PER_GRADE = 150;
const limiter = createRateLimiter({ maxConcurrent: 1, minIntervalMs: 1_000 });

function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function fetchGrade(baseYear: number, gradeCode: string): Promise<ResidenceRow[]> {
  const rows: ResidenceRow[] = [];
  for (let pageNo = 1; pageNo <= MAX_PAGES_PER_GRADE; pageNo++) {
    const page = await fetchResidencePage({ baseYear, gradeCode, pageNo }, { limiter });
    rows.push(...page.rows);
    if (page.rows.length < RESIDENCE_PAGE_SIZE || rows.length >= page.totalCount) return rows;
  }
  throw new Error(`등급 ${gradeCode}: ${MAX_PAGES_PER_GRADE}쪽을 넘음 (중단)`);
}

async function main() {
  const stats = parseStatsSnapshot(readFileSync(path.join(DATA_DIR, "stats.json"), "utf8"));
  const year = stats.displayYear;
  if (!year) throw new Error("응시자 통계 표시 연도가 없습니다");
  const previous = existsSync(REGIONS_PATH) ? parseRegionsSnapshot(readFileSync(REGIONS_PATH, "utf8")) : null;
  if (previous?.year === year) {
    console.log(`[skip] ${year}년 거주지별 접수 이미 있음`);
    setOutput("changed", "false");
    return;
  }

  const rows: ResidenceRow[] = [];
  for (const gradeCode of RESIDENCE_GRADE_CODES) rows.push(...(await fetchGrade(year, gradeCode)));
  const byName = aggregateByName(rows);
  const qualifications = parseSnapshot(readFileSync(path.join(DATA_DIR, "snapshot.json"), "utf8")).qualifications.filter((q) => q.grade !== PROFESSIONAL_GRADE);
  const items = Object.fromEntries(qualifications.flatMap((q) => (byName.has(q.name) ? [[q.jmCd, byName.get(q.name)!]] : [])));
  const unmatched = [...byName.keys()].filter((name) => !qualifications.some((q) => q.name === name));

  const snapshot: RegionsSnapshot = { version: 1, year, fetchedAt: new Date().toISOString(), items };
  writeFileSync(REGIONS_PATH, `${JSON.stringify(snapshot)}\n`);
  console.log(`[ok] ${year}년 ${rows.length}행 → ${Object.keys(items).length}개 종목 (이름이 안 맞은 종목 ${unmatched.length}개: ${unmatched.slice(0, 10).join(", ")})`);
  setOutput("changed", "true");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
