import { expect, test } from "@playwright/test";

const rows = (page: import("@playwright/test").Page) => page.getByTestId("ranking").getByRole("listitem");

test.describe("응시자 순위", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/ranking");
  });

  test("응시자 많은 순: 50개씩, 더 보기로 늘어난다", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/자격증 응시자 순위 \d{4}/);
    await expect(rows(page)).toHaveCount(50);
    await page.getByRole("button", { name: /더 보기/ }).click();
    await expect(rows(page)).toHaveCount(100);
  });

  test("등급 필터: 기술사만", async ({ page }) => {
    await page.getByRole("group", { name: "등급 필터" }).getByRole("button", { name: "기술사", exact: true }).click();
    for (const text of (await rows(page).allTextContents()).slice(0, 10)) expect(text).toContain("기술사");
  });

  test("합격률 높은 순: 최종 합격률이 내림차순", async ({ page }) => {
    await page.getByRole("tab", { name: "합격률 높은 순" }).click();
    const texts = await rows(page).allTextContents();
    const rates = texts.slice(0, 10).map((t) => Number(t.match(/최종 ([\d.]+)%/)![1]));
    expect(rates).toEqual([...rates].sort((a, b) => b - a));
  });

  test("종목 상세에 응시 현황과 순위 링크", async ({ page }) => {
    await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
    const section = page.getByRole("region", { name: /응시 현황/ });
    await expect(section.getByText("필기 응시자", { exact: true })).toBeVisible();
    await expect(section.getByRole("link", { name: /응시자 전체 \d+위/ })).toHaveAttribute("href", "/ranking/popular");
  });
});
