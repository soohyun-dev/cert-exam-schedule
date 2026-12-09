import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { assetLimitViolations, freeTierViolations, MAX_ASSET_FILE_BYTES, MAX_ASSET_FILES, parseJsonc } from "./freeTier";

const WRANGLER_CONFIG = path.join(process.cwd(), "wrangler.jsonc");

describe("Cloudflare 무료 방어선", () => {
  it("저장소의 wrangler.jsonc는 정적 파일만 올리고 유료 가능 기능을 쓰지 않는다", () => {
    expect(freeTierViolations(parseJsonc(readFileSync(WRANGLER_CONFIG, "utf8")))).toEqual([]);
  });

  it("Worker 코드·저장소 바인딩·요청마다 실행을 잡아낸다", () => {
    const config = { main: "src/index.ts", r2_buckets: [], assets: { directory: "./out", run_worker_first: true } };
    expect(freeTierViolations(config)).toEqual(["금지된 설정: main", "금지된 설정: r2_buckets", "assets.run_worker_first 금지 (요청마다 Worker 실행)"]);
  });

  it("정적 파일 폴더가 없으면 위반", () => {
    expect(freeTierViolations({ name: "x" })).toContain("assets.directory가 없음 (정적 파일만 올려야 함)");
  });

  it("파일 수·크기 한도", () => {
    expect(assetLimitViolations([{ path: "a.html", bytes: 10 }])).toEqual([]);
    expect(assetLimitViolations([{ path: "big.png", bytes: MAX_ASSET_FILE_BYTES + 1 }])[0]).toContain("big.png");
    expect(assetLimitViolations(Array.from({ length: MAX_ASSET_FILES + 1 }, (_, i) => ({ path: `${i}`, bytes: 1 })))[0]).toContain("한도");
  });

  it("parseJsonc: 주석과 끝 쉼표를 지우고, 문자열 안 // 는 남긴다", () => {
    expect(parseJsonc('{\n // 주석\n "url": "https://a.b", /* 블록 */ "x": [1,],\n}')).toEqual({ url: "https://a.b", x: [1] });
  });
});
