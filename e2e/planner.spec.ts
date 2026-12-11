import { expect, test } from "@playwright/test";

test("플래너: 목표 회차를 정하면 가까운 할 일 D-day, 체크리스트는 새로고침해도 남는다", async ({ page }) => {
  // 2026-01-13: 기사 1회 필기 원서접수 01.12~01.15 진행 중
  await page.clock.setFixedTime(new Date("2026-01-13T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  const planner = page.getByRole("region", { name: "나의 시험 플래너" });

  await planner.getByRole("button", { name: "2026년 제1회" }).click();
  await expect(planner.getByText("목표: 2026년 제1회")).toBeVisible();
  await expect(planner.getByRole("listitem").filter({ hasText: "필기 접수 마감" })).toContainText("D-2");

  await planner.getByRole("checkbox", { name: "원서접수 완료" }).check();
  await page.reload();
  await expect(planner.getByRole("checkbox", { name: "원서접수 완료" })).toBeChecked();

  await planner.getByRole("button", { name: "목표 지우기" }).click();
  await expect(planner.getByText("어느 회차에")).toBeVisible();
});
