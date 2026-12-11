import { expect, test, type Page } from "@playwright/test";

/** 종목 머리의 더보기(⋯) 메뉴에서 비교에 담기 */
async function addToCompare(page: Page) {
  await page.getByRole("button", { name: "이 종목 더보기" }).click();
  await page.getByRole("button", { name: "비교에 담기" }).click();
}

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

  test("종목 페이지에서 비교함에 담아 아래 비교함으로 한 번에 비교", async ({ page }) => {
    await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
    await addToCompare(page);
    const tray = page.getByRole("complementary", { name: "비교함" });
    await expect(tray).toContainText("1/3");

    await page.goto(`/exam/${encodeURIComponent("전기산업기사")}`);
    await addToCompare(page);
    await expect(tray).toContainText("2/3");
    await tray.getByRole("link", { name: "2개 비교" }).click();

    const table = page.getByTestId("compare-table");
    await expect(table.getByRole("link", { name: "전기기사" })).toBeVisible();
    await expect(table.getByRole("link", { name: "전기산업기사" })).toBeVisible();
    await expect(tray).toHaveCount(0); // 비교 화면에선 숨김
  });

  test("비교함은 3개까지, 빼면 다시 담을 수 있다", async ({ page }) => {
    for (const name of ["전기기사", "전기산업기사", "전기기능사"]) {
      await page.goto(`/exam/${encodeURIComponent(name)}`);
      await addToCompare(page);
    }
    await page.goto(`/exam/${encodeURIComponent("정보처리기사")}`);
    await page.getByRole("button", { name: "이 종목 더보기" }).click();
    await expect(page.getByRole("button", { name: /비교함 가득/ })).toBeDisabled();
    const tray = page.getByRole("complementary", { name: "비교함" });
    await tray.getByRole("button", { name: "전기기능사 비교함에서 빼기" }).click();
    await page.getByRole("button", { name: "이 종목 더보기" }).click();
    await expect(page.getByRole("button", { name: "비교에 담기" })).toBeEnabled();
  });
});
