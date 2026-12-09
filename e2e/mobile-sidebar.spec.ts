import { expect, test } from "@playwright/test";

test.describe("모바일 사이드바 서랍", () => {
  test.skip(({ isMobile }) => !isMobile, "모바일 전용 (데스크톱은 사이드바가 항상 보임)");

  test("메뉴 버튼으로 열고, 전체 종목에서 고르면 이동하며 닫힌다", async ({ page }) => {
    await page.goto("/");
    const sidebar = page.getByRole("complementary", { name: "사이드바" });
    await expect(sidebar).toBeHidden();

    const menuButton = page.getByRole("button", { name: "메뉴 열기" });
    await menuButton.click();
    await expect(sidebar).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");

    await sidebar.locator("summary", { hasText: /^전문자격/ }).click();
    await sidebar.getByRole("link", { name: "세무사", exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`/exam/${encodeURIComponent("세무사")}$`));
    await expect(page.getByRole("heading", { level: 1 })).toContainText("세무사");
    await expect(sidebar).toBeHidden();
  });

  test("Esc와 닫기 버튼으로 닫힌다", async ({ page }) => {
    await page.goto("/");
    const sidebar = page.getByRole("complementary", { name: "사이드바" });
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(sidebar).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sidebar).toBeHidden();

    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await page.getByRole("button", { name: "메뉴 닫기" }).click();
    await expect(sidebar).toBeHidden();
  });
});
