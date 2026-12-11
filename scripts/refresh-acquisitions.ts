/**
 * 연령대별 취득자 갱신 (GitHub Actions에서 매일 실행하지만, 응시자 통계 표시 연도가 바뀔 때만 호출)
 *
 *   npm run acquisitions
 *
 * 2020년부터 응시자 통계 표시 연도까지를 더한다. 기준년도 응답 하나가 5년을 담아 기준년도 두 개(약 16회)면 된다.
 * 받은 기준년도 합계가 응시자 통계의 실기 합격자 수와 크게 다르면(열의 뜻이 바뀐 것) 저장하지 않는다.
 * 취득자는 검정 합격 말고 과정평가형 등도 들어 있어 합격자보다 조금 많다(2025: 491개 중 462개가 1~1.3배).
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { AGE_ACQUISITION_PAGE_SIZE, fetchAgeAcquisitionPage } from "../src/lib/data/api";
import { createRateLimiter } from "../src/lib/http/rateLimiter";
import { baseYearOf, FIRST_ACQUISITION_YEAR, parseAcquisitionsSnapshot, sumAcquisitions, type AcquisitionsSnapshot, type AgeRow } from "../src/lib/acquisitions/acquisitions";
import { parseStatsSnapshot } from "../src/lib/stats/refresh";
import { countsFor } from "../src/lib/stats/ranking";

const DATA_DIR = path.join(process.cwd(), "data");
const SNAPSHOT_PATH = path.join(DATA_DIR, "acquisitions.json");
/** 한 기준년도가 이보다 많은 쪽이면 응답이 이상한 것으로 보고 멈춘다 (2025 약 8쪽) */
const MAX_PAGES = 30;
/** 취득자 ÷ 실기 합격자가 이 범위면 같은 해의 같은 사람들로 본다 */
const MIN_ACQUIRED_RATIO = 1;
const MAX_ACQUIRED_RATIO = 1.3;
/** 범위를 벗어나도 되는 종목 비율 (몇 명뿐인 종목·종목코드가 바뀐 종목 여유) */
const MAX_OUT_OF_RANGE_RATIO = 0.15;
const limiter = createRateLimiter({ maxConcurrent: 1, minIntervalMs: 1_000 });

function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function fetchBase(baseYear: number): Promise<AgeRow[]> {
  const rows: AgeRow[] = [];
  for (let pageNo = 1; pageNo <= MAX_PAGES; pageNo++) {
    const page = await fetchAgeAcquisitionPage({ baseYear, pageNo }, { limiter });
    rows.push(...page.rows);
    if (page.rows.length < AGE_ACQUISITION_PAGE_SIZE || rows.length >= page.totalCount) return rows;
  }
  throw new Error(`${baseYear}년 기준: ${MAX_PAGES}쪽을 넘음 (중단)`);
}

async function main() {
  const stats = parseStatsSnapshot(readFileSync(path.join(DATA_DIR, "stats.json"), "utf8"));
  const toYear = stats.displayYear;
  if (!toYear) throw new Error("응시자 통계 표시 연도가 없습니다");
  const previous = existsSync(SNAPSHOT_PATH) ? parseAcquisitionsSnapshot(readFileSync(SNAPSHOT_PATH, "utf8")) : null;
  if (previous?.toYear === toYear) {
    console.log(`[skip] ${FIRST_ACQUISITION_YEAR}~${toYear}년 취득자 이미 있음`);
    setOutput("changed", "false");
    return;
  }

  const years = Array.from({ length: toYear - FIRST_ACQUISITION_YEAR + 1 }, (_, index) => FIRST_ACQUISITION_YEAR + index);
  const items: AcquisitionsSnapshot["items"] = {};
  for (const baseYear of new Set(years.map((year) => baseYearOf(year, toYear)))) {
    const rows = await fetchBase(baseYear);
    const ownYears = years.filter((year) => baseYearOf(year, toYear) === baseYear);
    for (const [jmCd, counts] of Object.entries(sumAcquisitions(rows, ownYears))) {
      const target = (items[jmCd] ??= { total: 0, ages: {} });
      target.total += counts.total;
      for (const [age, count] of Object.entries(counts.ages) as [keyof typeof counts.ages, number][]) target.ages[age] = (target.ages[age] ?? 0) + count;
    }
    if (baseYear === toYear) assertMatchesStats(rows, toYear, stats);
  }

  const snapshot: AcquisitionsSnapshot = { version: 2, fromYear: FIRST_ACQUISITION_YEAR, toYear, fetchedAt: new Date().toISOString(), items };
  writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot)}\n`);
  console.log(`[ok] ${FIRST_ACQUISITION_YEAR}~${toYear}년 취득자 ${Object.keys(items).length}개 종목`);
  setOutput("changed", "true");
}

/** 기준년도 열(yy6)의 종목별 합계가 그해 실기 합격자 수와 비슷한지 */
function assertMatchesStats(rows: AgeRow[], year: number, stats: ReturnType<typeof parseStatsSnapshot>) {
  const sums = new Map<string, number>();
  for (const row of rows) sums.set(row.jmCd, (sums.get(row.jmCd) ?? 0) + (row.byYear.get(year) ?? 0));
  const checked = Object.entries(stats.items).flatMap(([jmCd, entry]) => {
    const passed = countsFor(entry.practical, year)?.passed;
    if (!passed) return [];
    const ratio = (sums.get(jmCd) ?? 0) / passed;
    return [ratio >= MIN_ACQUIRED_RATIO && ratio <= MAX_ACQUIRED_RATIO];
  });
  const outOfRange = checked.filter((isClose) => !isClose).length;
  console.log(`[check] ${year}년 실기 합격자와 크게 다른 종목 ${outOfRange}/${checked.length}`);
  if (checked.length === 0 || outOfRange / checked.length > MAX_OUT_OF_RANGE_RATIO) throw new Error("취득자 합계가 응시자 통계와 크게 달라 저장하지 않음");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
