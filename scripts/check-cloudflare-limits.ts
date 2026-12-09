/**
 * 배포 직전 방어선: wrangler 설정이 무료 방어선을 지키는지, out/ 정적 파일이 무료 한도 안인지 검사한다.
 * 하나라도 어기면 종료 코드 1로 배포를 막는다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { assetLimitViolations, freeTierViolations, parseJsonc, type AssetFile } from "../src/lib/hosting/freeTier";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "out");

function listFiles(dir: string): AssetFile[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [{ path: path.relative(OUT_DIR, fullPath), bytes: statSync(fullPath).size }];
  });
}

const config = parseJsonc(readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8"));
const files = listFiles(OUT_DIR);
const violations = [...freeTierViolations(config), ...assetLimitViolations(files)];

const totalMb = files.reduce((sum, f) => sum + f.bytes, 0) / 1024 / 1024;
console.log(`[free-tier] 정적 파일 ${files.length}개, ${totalMb.toFixed(1)}MB`);
if (violations.length > 0) {
  for (const violation of violations) console.error(`[free-tier] ✗ ${violation}`);
  process.exit(1);
}
console.log("[free-tier] ✓ 무료 방어선 통과");
