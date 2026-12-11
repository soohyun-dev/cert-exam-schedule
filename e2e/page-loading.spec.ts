import { expect, test } from "@playwright/test";

/** 다음 페이지 데이터(RSC)를 일부러 늦춰 기다리는 동안의 화면을 본다 */
const SLOW_RESPONSE_MS = 1500;

test("페이지 데이터를 기다리는 동안 본문 자리에 로딩 화면, 도착하면 새 페이지", async ({ page }) => {
  await page.goto("/ranking");
  await page.getByRole("link", { name: /통계 리포트/ }).first().click();
  await expect(page).toHaveURL(/\/report\/\d{4}$/);
  await page.route(/_rsc=/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_RESPONSE_MS));
    await route.continue();
  });
  await page.getByRole("link", { name: "자격증 응시자 순위", exact: true }).click();

  const loading = page.getByRole("status", { name: "페이지 불러오는 중" });
  await expect(loading).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeHidden();

  await expect(page.getByRole("heading", { level: 1 })).toContainText("자격증 응시자 순위");
  await expect(loading).toBeHidden();
});

test("평소에는 로딩 화면이 안 보임", async ({ page }) => {
  await page.goto("/ranking");
  await expect(page.getByRole("status", { name: "페이지 불러오는 중" })).toBeHidden();
});
