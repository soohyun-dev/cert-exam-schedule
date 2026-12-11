import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

const hasAcquisitions = existsSync("data/acquisitions.json");

test("순위에서 연령대별 많이 딴 자격증으로, 연령대를 바꾸고 종목으로", async ({ page }) => {
  test.skip(!hasAcquisitions, "취득자 데이터를 아직 다 받지 못함");
  await page.goto("/ranking");
  await page.getByRole("link", { name: "연령대별 많이 딴 자격증 →" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^20대가 많이 딴 자격증 TOP 30$/);
  await page.getByRole("navigation", { name: "다른 연령대" }).getByRole("link", { name: "40대" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^40대가 많이 딴 자격증/);
  await expect(page.locator("main ol > li")).toHaveCount(30);
});

test("종목 응시 현황에 2020년 이후 취득자 연령대 한 줄", async ({ page }) => {
  test.skip(!hasAcquisitions, "취득자 데이터를 아직 다 받지 못함");
  await page.goto(`/exam/${encodeURIComponent("정보처리기사")}`);
  await expect(page.getByText(/2020~\d{4}년 취득자는 20대가 [\d.]+%로 가장 많아요/)).toBeVisible();
});
