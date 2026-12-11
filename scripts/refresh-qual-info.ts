/**
 * 종목별 시험과목·검정방법·합격기준 갱신 (GitHub Actions에서 매일 실행, 30일 지난 종목만)
 *
 *   npm run qual-info            # 30일 지난 종목만, 실행당 상한까지
 *   npm run qual-info -- --raw-dir=<폴더>   # 받은 원문을 폴더에도 저장(확인용)
 *
 * 국가기술자격만(국가전문자격은 표를 펼친 글이라 뽑지 않음). 종목마다 1회.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchQualInfoXml } from "../src/lib/data/api";
import { parseSnapshot } from "../src/lib/data/snapshot";
import { PROFESSIONAL_GRADE } from "../src/lib/data/types";
import { createRateLimiter } from "../src/lib/http/rateLimiter";
import { acquisitionOf, parseQualInfoSnapshot, type QualInfoSnapshot } from "../src/lib/info/acquisition";

const DATA_DIR = path.join(process.cwd(), "data");
const INFO_PATH = path.join(DATA_DIR, "qual-info.json");
/** 시험과목·합격기준은 거의 바뀌지 않아 한 달에 한 번 */
const REFRESH_INTERVAL_DAYS = 30;
const DAY_MS = 86_400_000;
/** 한 번 실행의 호출 상한 (개발계정 하루 1,000회에 여유) */
const MAX_CALLS = 600;
const limiter = createRateLimiter({ maxConcurrent: 1, minIntervalMs: 1_000 });

function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function main() {
  const rawDir = process.argv.find((arg) => arg.startsWith("--raw-dir="))?.slice("--raw-dir=".length);
  const previous: QualInfoSnapshot = existsSync(INFO_PATH) ? parseQualInfoSnapshot(readFileSync(INFO_PATH, "utf8")) : { version: 1, items: {} };
  const technical = parseSnapshot(readFileSync(path.join(DATA_DIR, "snapshot.json"), "utf8")).qualifications.filter((q) => q.grade !== PROFESSIONAL_GRADE);
  const isStale = (jmCd: string) => {
    const fetchedAt = previous.items[jmCd]?.fetchedAt;
    return !fetchedAt || Date.now() - Date.parse(fetchedAt) >= REFRESH_INTERVAL_DAYS * DAY_MS;
  };
  const targets = technical.filter((q) => isStale(q.jmCd)).slice(0, MAX_CALLS);
  if (targets.length === 0) {
    console.log("[skip] 30일 안에 모두 받음");
    setOutput("changed", "false");
    return;
  }

  const items = { ...previous.items };
  let failed = 0;
  for (const { jmCd } of targets) {
    try {
      const xml = await fetchQualInfoXml(jmCd, { limiter });
      if (rawDir) writeFileSync(path.join(rawDir, `${jmCd}.xml`), xml);
      items[jmCd] = { fetchedAt: new Date().toISOString(), acquisition: acquisitionOf(xml) };
    } catch (error) {
      failed += 1;
      console.warn(`[warn] ${jmCd}: ${error instanceof Error ? error.message : error}`);
    }
  }
  const snapshot: QualInfoSnapshot = { version: 1, items };
  writeFileSync(INFO_PATH, `${JSON.stringify(snapshot)}\n`);
  const parsed = Object.values(items).filter((item) => item.acquisition).length;
  console.log(`[ok] ${targets.length - failed}개 받음(실패 ${failed}) · 뽑은 종목 ${parsed}/${Object.keys(items).length}`);
  // 받은 시각도 커밋해야 다음 날 같은 종목을 다시 받지 않는다(30일에 한 번 커밋)
  setOutput("changed", targets.length > failed ? "true" : "false");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
