/**
 * 본문 글꼴을 public/에 복사한다 (dev·build 전에 자동 실행). 저장소에는 넣지 않는다(.gitignore).
 * 자세한 이유는 src/lib/brand/fontAssets.ts.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { FONT_FILES_DIR_NAME, FONT_SOURCE_DIR, FONT_STYLESHEET_NAME, fontPublicDir } from "../src/lib/brand/fontAssets";

const PUBLIC_FONTS_DIR = path.join(process.cwd(), "public", "fonts");
const target = path.join(process.cwd(), "public", fontPublicDir());

if (!existsSync(target)) {
  // 예전 버전 폴더가 남아 배포 파일 수를 늘리지 않게 비우고 시작한다
  rmSync(PUBLIC_FONTS_DIR, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  cpSync(path.join(FONT_SOURCE_DIR, FONT_STYLESHEET_NAME), path.join(target, FONT_STYLESHEET_NAME));
  cpSync(path.join(FONT_SOURCE_DIR, FONT_FILES_DIR_NAME), path.join(target, FONT_FILES_DIR_NAME), { recursive: true });
}
console.log(`[fonts] ${path.relative(process.cwd(), target)}`);
