import { readFileSync } from "node:fs";
import path from "node:path";

/*
 * 본문 글꼴 Pretendard(OFL)의 동적 서브셋. 글꼴 선언(@font-face 92개)이 CSS 번들에 들어가면
 * 첫 화면을 막는 CSS의 절반 이상이 되므로, public/로 복사해 화면을 막지 않게 따로 불러온다.
 * 경로에 버전을 넣어 오래 캐시해도 글꼴을 올리면 새 주소가 된다.
 */
const PACKAGE_DIR = path.join(process.cwd(), "node_modules", "pretendard");
export const FONT_SOURCE_DIR = path.join(PACKAGE_DIR, "dist", "web", "variable");
export const FONT_STYLESHEET_NAME = "pretendardvariable-dynamic-subset.css";
/** CSS가 상대 경로로 가리키는 글꼴 조각 폴더 */
export const FONT_FILES_DIR_NAME = "woff2-dynamic-subset";

function pretendardVersion(): string {
  const { version } = JSON.parse(readFileSync(path.join(PACKAGE_DIR, "package.json"), "utf8")) as { version: string };
  return version;
}

/** public/ 기준 폴더. 예: "fonts/pretendard-1.3.9" */
export function fontPublicDir(): string {
  return `fonts/pretendard-${pretendardVersion()}`;
}

/** 페이지에서 불러올 글꼴 CSS 주소 */
export function fontStylesheetHref(): string {
  return `/${fontPublicDir()}/${FONT_STYLESHEET_NAME}`;
}
