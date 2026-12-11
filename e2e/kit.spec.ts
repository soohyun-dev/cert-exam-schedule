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
