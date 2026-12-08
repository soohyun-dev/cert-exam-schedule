import { readFileSync } from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.join(process.cwd(), "fixtures");

/** fixtures/ 의 실제 API 응답 원문 */
export function readFixture(name: string): string {
  return readFileSync(path.join(FIXTURE_DIR, name), "utf8");
}
