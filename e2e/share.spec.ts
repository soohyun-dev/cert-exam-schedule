import { expect, test } from "@playwright/test";

test("공유 창이 없는 브라우저는 공유 버튼으로 링크를 복사한다", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "클립보드 권한은 크로미움에서만 확인");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
  });
  await page.goto(`/exam/${encodeURIComponent("세무사")}`);

  await page.getByRole("button", { name: "공유", exact: true }).click();
  await page.getByRole("button", { name: "링크 복사" }).click();
  // 메뉴를 누르며 화면이 내려가 모바일 행동 바의 공유 버튼도 보일 수 있어 머리 버튼 줄로 좁힌다
  await expect(page.locator("#exam-actions").getByRole("button", { name: "공유", exact: true })).toContainText("링크 복사됨");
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
  await page.getByRole("button", { name: "다른 앱으로 공유" }).click();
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
  await expect(page.getByRole("button", { name: "공유", exact: true })).toBeVisible();
  expect(sdkRequests).toHaveLength(0);
  await page.getByRole("button", { name: "공유", exact: true }).click();
  await expect(page.getByRole("button", { name: "카카오톡으로 공유" })).toBeVisible();
});

test("다음 일정 카드에서 D-day 카드 이미지를 만들어 저장할 수 있다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-01T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("정보처리기사")}`);
  await page.getByRole("button", { name: "D-day 카드 만들기" }).click();
  const dialog = page.getByRole("dialog", { name: "D-day 카드" });
  await expect(dialog.getByRole("img", { name: /정보처리기사 .* D-\d+ 카드/ })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "이미지 저장" })).toHaveAttribute("download", /^정보처리기사-D-\d+\.png$/);
});
