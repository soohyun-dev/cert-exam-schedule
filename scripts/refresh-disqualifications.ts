/**
 * 국가자격 종목 결격사유 갱신 (GitHub Actions에서 매일 실행, 호출 1회)
 *
 *   npm run disqualifications
 *
 * 내용이 바뀌었을 때만 data/disqualifications.json을 다시 쓴다(받은 시각만 바뀌면 커밋하지 않음).
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchDisqualifications } from "../src/lib/data/api";
import { isSameDisqualifications, parseDisqualificationsSnapshot, serializeDisqualificationsSnapshot } from "../src/lib/data/disqualifications";

const DISQUALIFICATIONS_PATH = path.join(process.cwd(), "data", "disqualifications.json");

function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function main() {
  const previous = existsSync(DISQUALIFICATIONS_PATH) ? parseDisqualificationsSnapshot(readFileSync(DISQUALIFICATIONS_PATH, "utf8")) : null;
  const { data, fetchedAt } = await fetchDisqualifications();
  if (Object.keys(data).length === 0) throw new Error("결격사유가 비어 있습니다 (예전 파일 유지)");
  if (previous && isSameDisqualifications(previous.items, data)) {
    console.log("[skip] 결격사유 변경 없음");
    setOutput("changed", "false");
    return;
  }
  writeFileSync(DISQUALIFICATIONS_PATH, serializeDisqualificationsSnapshot({ version: 1, fetchedAt, items: data }));
  console.log(`[ok] 결격사유 ${Object.keys(data).length}개 종목`);
  setOutput("changed", "true");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
