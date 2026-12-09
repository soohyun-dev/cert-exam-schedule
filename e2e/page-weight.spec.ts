import { expect, test } from "@playwright/test";

/**
 * 종목 페이지(600여 개)는 배포마다 모두 저장되므로 한 페이지가 조금만 커져도 배포 용량이 크게 는다.
 * 예전에 전체 종목 목록·검색 색인을 페이지마다 넣어 HTML이 410KB까지 커진 적이 있어 상한을 둔다.
 */
const MAX_EXAM_PAGE_BYTES = 120_000;

test("종목 페이지 HTML이 너무 커지지 않는다", async ({ request }) => {
  const response = await request.get(`/exam/${encodeURIComponent("공인노무사")}`);
  const body = await response.body();
  expect(body.length).toBeLessThan(MAX_EXAM_PAGE_BYTES);
});
