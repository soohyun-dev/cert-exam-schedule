import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/**
 * 종목 페이지 무게 상한. 예전에 전체 종목 목록·검색 색인을 페이지마다 넣어 HTML이 410KB까지 커진 적이 있다.
 * 실제로 내려받는 압축(gzip) 크기로 본다. 원본 크기는 Next가 서버 화면을 HTML과 RSC 데이터로 두 번 담아 부풀려 보이고,
 * 예전 원본 120KB 상한은 가벼운 종목(공인노무사)만 재서 무거운 인기 종목(통계·등급 사다리 있음)의 초과를 놓쳤다.
 * - 보통 종목: 인기 종목 중 가장 무거운 축(정보처리기사·전기기사) 기준 (2026-12 약 22KB → 2027 공고 반영 후 약 29.8KB).
 *   화면 맨 아래 상호 소개 광고 한 줄(약 0.2KB)을 넣으며 30KB → 31KB로 올렸다 (2026-12-30).
 * - 상시 시험 종목(회차 40개 이상): 회차표가 길어 따로 (2026-12 약 36KB).
 *   회차표를 카드·표 두 벌에서 표 하나(모바일은 CSS로 카드 모양)로 합쳐 41KB → 36KB.
 */
const MAX_EXAM_PAGE_GZIP_BYTES = 31_000;
const MAX_CONTINUOUS_EXAM_PAGE_GZIP_BYTES = 40_000;
const HEAVY_REGULAR_EXAMS = ["정보처리기사", "전기기사", "공인노무사"];

async function examPageBody(request: import("@playwright/test").APIRequestContext, name: string) {
  const response = await request.get(`/exam/${encodeURIComponent(name)}`);
  return response.body();
}

for (const name of HEAVY_REGULAR_EXAMS) {
  test(`보통 종목 페이지(${name}) 압축 크기가 상한 안이다`, async ({ request }) => {
    expect(gzipSync(await examPageBody(request, name)).length).toBeLessThan(MAX_EXAM_PAGE_GZIP_BYTES);
  });
}

test("회차가 많은 상시 시험 종목 페이지도 압축 크기가 상한 안이다", async ({ request }) => {
  expect(gzipSync(await examPageBody(request, "제빵기능사")).length).toBeLessThan(MAX_CONTINUOUS_EXAM_PAGE_GZIP_BYTES);
});

/**
 * 홈 무게 상한. 전 종목 링크 613개를 홈에서 /exams로 옮기고(2026-12-11 35KB → 15KB), 다시 쌓이지 않게 지킨다.
 */
const MAX_HOME_GZIP_BYTES = 30_000;

test("홈 압축 크기가 상한 안이다", async ({ request }) => {
  const response = await request.get("/");
  expect(gzipSync(await response.body()).length).toBeLessThan(MAX_HOME_GZIP_BYTES);
});
