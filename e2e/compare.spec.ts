import { expect, test } from "@playwright/test";

test.describe("종목 비교", () => {
  test("검색으로 두 종목을 추가하면 일정·합격률을 나란히, 주소에 남는다", async ({ page }) => {
    // 2026-01-13: 기사 1회 필기 원서접수 01.12~01.15 진행 중
    await page.clock.setFixedTime(new Date("2026-01-13T10:00:00+09:00"));
    await page.goto("/compare");
    const search = page.getByRole("combobox", { name: "비교할 종목 추가" });

    await search.fill("전기기사");
    await page.getByRole("option", { name: /^전기기사/ }).click();
    await search.fill("정처기");
    // 검색 결과가 바뀐 뒤에 Enter (부하가 클 때 이전 결과로 Enter가 눌리던 경합 방지)
    await expect(page.getByRole("option").first()).toContainText("정보처리기사");
    await search.press("Enter");

    await expect(page).toHaveURL(/items=.+,.+/);
    const table = page.getByTestId("compare-table");
    await expect(table.getByRole("link", { name: "전기기사" })).toBeVisible();
    await expect(table.getByRole("link", { name: "정보처리기사" })).toBeVisible();
    await expect(table.getByRole("row", { name: /다음 원서접수/ })).toContainText("접수 중 · 마감 D-2");
    await expect(table.getByRole("row", { name: /최종 합격률/ })).toContainText("%");

    await table.getByRole("button", { name: "전기기사 비교에서 빼기" }).click();
    await expect(table.getByRole("link", { name: "전기기사" })).toHaveCount(0);
  });

  test("상세의 비교하기 버튼으로 그 종목이 담긴 비교 화면", async ({ page }) => {
    await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
    await page.getByRole("link", { name: "비교하기" }).click();
    await expect(page.getByTestId("compare-table").getByRole("link", { name: "전기기사" })).toBeVisible();
  });
});
