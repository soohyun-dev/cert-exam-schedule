import { expect, test } from "@playwright/test";
import { examAwaitingNextYear } from "./homeData";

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

test("준비 기간 계산: 내 공부 속도로 시험까지 공부할 수 있는 날과 총 시간, 속도는 기억한다", async ({ page }) => {
  // 2026-01-02 → 필기 01.30: 28일
  await page.clock.setFixedTime(new Date("2026-01-02T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  const planner = page.getByRole("region", { name: "나의 시험 플래너" });
  await planner.getByRole("button", { name: "2026년 제1회" }).click();

  const written = planner.getByRole("listitem").filter({ hasText: "필기시험(1.30" });
  await expect(written).toContainText("20일"); // 기본: 하루 2시간, 주 5일
  await expect(written).toContainText("40시간");

  await planner.getByLabel("하루 공부 시간").selectOption("3");
  await planner.getByLabel("일주일 공부 일수").selectOption("7");
  await expect(written).toContainText("28일");
  await expect(written).toContainText("84시간");
  await page.reload();
  await expect(planner.getByLabel("하루 공부 시간")).toHaveValue("3");
});

test("플래너: 올해 시험이 끝나면 내년 회차를 예상으로 목표에 둘 수 있다", async ({ page }) => {
  // 내년 공고 여부는 데이터에 따라 바뀌므로, 올해가 끝났고 내년은 공고 전인 종목을 스냅샷에서 고른다
  const exam = examAwaitingNextYear();
  test.skip(!exam, "내년 공고를 기다리는 종목이 없음");
  await page.clock.setFixedTime(new Date(`${exam!.dayAfterYear}T10:00:00+09:00`));
  await page.goto(`/exam/${encodeURIComponent(exam!.slug)}`);
  const planner = page.getByRole("region", { name: "나의 시험 플래너" });

  const estimated = planner.getByRole("button", { name: /\(예상\)$/ }).first();
  const target = (await estimated.textContent())!.replace(" (예상)", "");
  await estimated.click();
  await expect(planner.getByText(`목표: ${target}`)).toBeVisible();
  await expect(planner.getByText("공고되면 날짜와 D-day가 자동으로 나와요")).toBeVisible();
});
