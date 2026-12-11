import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 연도를 하드코딩하지 않고 빌드에 쓴 스냅샷의 마지막 해(내년)로
const year = String((JSON.parse(readFileSync("data/snapshot.json", "utf8")) as { years: number[] }).years.at(-1));

test("한 장 포스터: 연도 일정에서 들어가 이미지를 보고 저장할 수 있다", async ({ page, request }) => {
  await page.goto(`/schedule/${year}`);
  await page.getByRole("link", { name: new RegExp(`${year} 시험일정 한 장 정리`) }).click();

  await expect(page.getByRole("heading", { level: 1, name: `${year} 자격증 시험일정 한 장 정리` })).toBeVisible();
  const image = page.getByRole("img", { name: new RegExp(`${year} 국가기술자격`) });
  await expect(image).toBeVisible();
  const save = page.getByRole("link", { name: "이미지 저장" });
  await expect(save).toHaveAttribute("download", `${year}_자격증_시험일정_시험모아.png`);

  const response = await request.get(`/schedule/${year}/poster.png`);
  expect(response.headers()["content-type"]).toBe("image/png");
});
