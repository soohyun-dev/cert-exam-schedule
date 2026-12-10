import { expect, test } from "@playwright/test";

test("공유 창이 없는 브라우저는 공유 버튼으로 링크를 복사한다", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "클립보드 권한은 크로미움에서만 확인");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
  });
  await page.goto(`/exam/${encodeURIComponent("세무사")}`);

  await page.getByRole("button", { name: "공유", exact: true }).click();
  await expect(page.getByRole("button", { name: "링크 복사됨" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(decodeURIComponent(copied)).toContain("/exam/세무사");
});

test("공유 창이 있으면 제목과 주소를 넘긴다", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async (data: ShareData) => {
        (window as unknown as { shared: ShareData }).shared = data;
      },
    });
  });
  await page.goto(`/exam/${encodeURIComponent("세무사")}`);
  await page.getByRole("button", { name: "공유", exact: true }).click();
  const shared = await page.evaluate(() => (window as unknown as { shared: ShareData }).shared);
  expect(shared.title).toMatch(/^세무사 시험일정 \d{4}$/);
  expect(decodeURIComponent(shared.url ?? "")).toContain("/exam/세무사");
});

test("종목 페이지에 카카오톡 공유 버튼 (SDK는 손이 가기 전까지 받지 않음)", async ({ page }) => {
  const sdkRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("kakao_js_sdk")) sdkRequests.push(request.url());
  });
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  await expect(page.getByRole("button", { name: "카톡 공유" })).toBeVisible();
  expect(sdkRequests).toHaveLength(0);
});
