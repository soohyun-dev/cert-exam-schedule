import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const stats = JSON.parse(readFileSync("data/stats.json", "utf8")) as { displayYear: number | null };

test("통계 리포트: 순위 페이지에서 들어가 증감·결시율 순위와 공유 이미지를 본다", async ({ page, request }) => {
  test.skip(!stats.displayYear, "통계 수집 전");
  const year = stats.displayYear!;
  await page.goto("/ranking");
  await page.getByRole("link", { name: `${year} 통계 리포트` }).click();
  await expect(page.getByRole("heading", { level: 1, name: `${year} 자격증 통계 리포트` })).toBeVisible();
  for (const name of ["응시자가 가장 많이 늘어난 종목", "응시자가 가장 많이 줄어든 종목", "결시율이 높은 종목"]) {
    await expect(page.getByRole("region", { name }).getByRole("listitem")).toHaveCount(10);
  }
  await expect(page.getByRole("link", { name: "이미지 저장" })).toHaveAttribute("download", `${year}_자격증_통계_리포트_시험모아.png`);
  const image = await request.get(`/report/${year}/card.png`);
  expect(image.headers()["content-type"]).toContain("image/png");
});
