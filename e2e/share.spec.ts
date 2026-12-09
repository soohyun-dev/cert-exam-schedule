import { expect, test } from "@playwright/test";

test("공유 창이 없는 브라우저는 공유 버튼으로 링크를 복사한다", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "클립보드 권한은 크로미움에서만 확인");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
  });
  await page.goto(`/exam/${encodeURIComponent("세무사")}`);

  await page.getByRole("button", { name: "공유" }).click();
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
  await page.getByRole("button", { name: "공유" }).click();
  const shared = await page.evaluate(() => (window as unknown as { shared: ShareData }).shared);
  expect(shared.title).toMatch(/^세무사 시험일정 \d{4}$/);
  expect(decodeURIComponent(shared.url ?? "")).toContain("/exam/세무사");
});
