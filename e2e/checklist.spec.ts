import { expect, test } from "@playwright/test";

test("시험 일주일 안이면 다음 일정 카드에서 체크리스트로, 다 체크하면 준비 끝", async ({ page }) => {
  // 전기기사 2026 제3회 실기시험 10.24 시작 → 10.20은 4일 전
  await page.clock.setFixedTime(new Date("2026-10-20T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  await page.getByTestId("next-event").getByRole("link", { name: /시험 전날 체크리스트/ }).click();

  await expect(page.getByRole("heading", { level: 1, name: "시험 전날 체크리스트" })).toBeVisible();
  const items = page.getByRole("checkbox");
  for (const item of await items.all()) await item.check();
  await expect(page.getByText("준비 끝!")).toBeVisible();
});

test("시험이 멀면 체크리스트 링크를 띄우지 않는다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-09-22T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  await expect(page.getByTestId("next-event")).toBeVisible();
  await expect(page.getByRole("link", { name: /시험 전날 체크리스트/ })).toHaveCount(0);
});
