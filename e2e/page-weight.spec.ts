import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";

/**
 * 종목 페이지 무게 상한. 예전에 전체 종목 목록·검색 색인을 페이지마다 넣어 HTML이 410KB까지 커진 적이 있다.
 * 실제로 내려받는 압축(gzip) 크기로 본다. 원본 크기는 Next가 서버 화면을 HTML과 RSC 데이터로 두 번 담아 부풀려 보이고,
 * 예전 원본 120KB 상한은 가벼운 종목(공인노무사)만 재서 무거운 인기 종목(통계·등급 사다리 있음)의 초과를 놓쳤다.
 * - 보통 종목: 인기 종목 중 가장 무거운 축(정보처리기사·전기기사) 기준 (2026-12 약 22KB)
 * - 상시 시험 종목(회차 40개 이상): 회차표가 길어 따로 (2026-12 약 41KB).
 *   수험생 검색 표현(접수 시간·필기 면제·내년 일정)에 맞춘 FAQ를 더하며 40KB → 42KB로 올림(2026-12-11).
 *   대신 FAQ 일정 줄은 4줄로 줄이고 브라우저 컴포넌트로 보내는 회차에서 API 설명 원문을 뺐다.
 */
const MAX_EXAM_PAGE_GZIP_BYTES = 30_000;
const MAX_CONTINUOUS_EXAM_PAGE_GZIP_BYTES = 42_000;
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
