import { expect, test } from "@playwright/test";

test.describe("순위 주제 페이지", () => {
  test("합격률 낮은 자격증: 전체 TOP 20과 등급별 순위, 종목으로 이동", async ({ page }) => {
    await page.goto("/ranking/hardest");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("합격률 낮은 자격증 순위");

    const overall = page.getByRole("region", { name: /전체 TOP 20/ });
    await expect(overall.getByRole("listitem")).toHaveCount(20);
    await expect(page.getByRole("heading", { name: "기사", level: 3, exact: true })).toBeVisible();

    const first = overall.getByRole("link").first();
    const name = await first.textContent();
    await first.click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(name!.trim());
  });

  test("순위표에서 주제 페이지로, 주제끼리 오갈 수 있다", async ({ page }) => {
    await page.goto("/ranking");
    await page.getByRole("link", { name: /어려운 자격증 TOP 20/ }).click();
    await expect(page).toHaveURL(/\/ranking\/hardest$/);
    await page.getByRole("link", { name: "인기 자격증" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("응시자 많은 자격증 순위");
  });

  test("종목 상세에서 합격률 순위로 이동", async ({ page }) => {
    await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
    await page.getByRole("link", { name: /합격률 낮은 순 \d+위/ }).click();
    await expect(page).toHaveURL(/\/ranking\/hardest$/);
  });

  test("없는 주제는 404", async ({ page }) => {
    const response = await page.goto("/ranking/nope");
    expect(response?.status()).toBe(404);
  });
});
