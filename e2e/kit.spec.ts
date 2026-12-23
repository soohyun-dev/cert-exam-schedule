import { expect, test } from "@playwright/test";

test("기관 키트: 종목을 고르면 위젯 미리보기와 iframe 코드", async ({ page }) => {
  await page.goto("/kit");
  await page.getByRole("combobox", { name: "위젯 종목" }).fill("정처기");
  await page.getByRole("option").first().click();
  const preview = page.frameLocator('iframe[title="정보처리기사 시험일정 위젯 미리보기"]');
  await expect(preview.getByRole("heading", { level: 1 })).toContainText("정보처리기사 시험일정");
  await expect(page.locator("code")).toContainText('<iframe src="');
});

test("위젯은 스크립트 없는 HTML로 내려온다", async ({ request }) => {
  const response = await request.get(`/embed/${encodeURIComponent("전기기사")}`);
  expect(response.headers()["content-type"]).toContain("text/html");
  const html = await response.text();
  expect(html).toContain("전기기사 시험일정");
  expect(html).not.toContain("<script");
});

test("위젯 '다음 회차만'은 같은 주소에 #next, 회차 하나만 보임", async ({ page }) => {
  await page.goto("/kit");
  // 남은 회차가 여럿인 종목이어야 한다(상시 종목은 연말에 회차가 하나만 남기도 함)
  await page.getByRole("combobox", { name: "위젯 종목" }).fill("전기기사");
  await page.getByRole("option", { name: /^전기기사/ }).first().click();
  const title = 'iframe[title="전기기사 시험일정 위젯 미리보기"]';
  await expect(page.frameLocator(title).getByRole("heading", { level: 2 }).nth(1)).toBeVisible();
  await page.getByText("다음 회차만").click();
  await expect(page.locator("code")).toContainText("#next");
  const preview = page.frameLocator(title);
  await expect(preview.getByRole("heading", { level: 2 }).first()).toBeVisible();
  await expect(preview.getByRole("heading", { level: 2, includeHidden: false })).toHaveCount(1);
});
