import { expect, test } from "@playwright/test";

test("메뉴를 누르면 다음 페이지를 받는 동안 위쪽 진행 막대가 보이고, 도착하면 사라진다", async ({ page, isMobile }) => {
  await page.goto("/");
  // 다음 페이지 데이터를 늦게 줘서 기다리는 동안을 확인한다
  await page.route(/\/about(\.txt|\/__next).*/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_200));
    await route.continue();
  });
  if (isMobile) await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("link", { name: "소개" }).filter({ visible: true }).first().click();

  await expect(page.getByRole("progressbar", { name: "페이지 이동 중" })).toBeVisible();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("progressbar", { name: "페이지 이동 중" })).toHaveCount(0);
});
