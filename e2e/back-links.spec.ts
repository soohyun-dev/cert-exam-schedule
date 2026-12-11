import { expect, test } from "@playwright/test";

test("순위 → 통계 리포트에서 맨 위 뒤로가기로 순위로", async ({ page }) => {
  await page.goto("/ranking");
  await page.getByRole("link", { name: /통계 리포트/ }).first().click();
  await expect(page).toHaveURL(/\/report\/\d{4}$/);
  await page.getByRole("link", { name: "자격증 응시자 순위", exact: true }).click();
  await expect(page).toHaveURL(/\/ranking$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("자격증 응시자 순위");
});

test("검색으로 바로 들어온 하위 페이지도 맨 위에서 상위로 갈 수 있음", async ({ page }) => {
  for (const [path, label, parent] of [
    ["/field/" + encodeURIComponent("전기-전자"), "분야별 자격증", /\/field$/],
    ["/exam-sites/" + encodeURIComponent("서울"), "시험장 찾기", /\/exam-sites$/],
    ["/ranking/hardest", "자격증 응시자 순위", /\/ranking$/],
  ] as const) {
    await page.goto(path);
    await page.getByRole("link", { name: label, exact: true }).first().click();
    await expect(page).toHaveURL(parent);
  }
});
