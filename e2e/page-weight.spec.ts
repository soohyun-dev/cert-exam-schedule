import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/**
 * 종목 페이지 무게 상한. 예전에 전체 종목 목록·검색 색인을 페이지마다 넣어 HTML이 410KB까지 커진 적이 있다.
 * - 보통 종목(회차 1~4개)은 원본 HTML 크기로 본다.
 * - 상시 시험 종목(회차 40개 이상)은 회차표가 길어 원본이 크므로, 실제로 내려받는 압축 크기로 본다.
 */
const MAX_EXAM_PAGE_BYTES = 120_000;
const MAX_CONTINUOUS_EXAM_PAGE_GZIP_BYTES = 40_000;

async function examPageBody(request: import("@playwright/test").APIRequestContext, name: string) {
  const response = await request.get(`/exam/${encodeURIComponent(name)}`);
  return response.body();
}

test("보통 종목 페이지 HTML이 너무 커지지 않는다", async ({ request }) => {
  expect((await examPageBody(request, "공인노무사")).length).toBeLessThan(MAX_EXAM_PAGE_BYTES);
});

test("회차가 많은 상시 시험 종목 페이지도 압축 크기가 상한 안이다", async ({ request }) => {
  expect(gzipSync(await examPageBody(request, "제빵기능사")).length).toBeLessThan(MAX_CONTINUOUS_EXAM_PAGE_GZIP_BYTES);
});
