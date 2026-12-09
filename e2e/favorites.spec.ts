import { expect, test } from "@playwright/test";

test.describe("즐겨찾기 (내 종목)", () => {
  test("상세에서 즐겨찾기하면 메인 '내 종목'에 다음 일정과 D-day가 나온다", async ({ page }) => {
    // 전기기사 2026 제1회 실기 원서접수 03.23 시작
    await page.clock.setFixedTime(new Date("2026-03-17T10:00:00+09:00"));
    await page.goto("/");
    const myExams = page.getByRole("main").getByRole("region", { name: /^내 종목/ });
    await expect(myExams).toContainText("즐겨찾기");

    await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
    const button = page.getByRole("button", { name: "즐겨찾기" });
    await button.click();
    await expect(page.getByRole("button", { name: "내 종목" })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/");
    await expect(myExams.getByRole("link", { name: "전기기사" })).toBeVisible();
    await expect(myExams).toContainText("실기 원서접수 시작");
    await expect(myExams).toContainText("D-6");

    const download = page.waitForEvent("download");
    await myExams.getByRole("button", { name: "내 종목 캘린더 받기" }).click();
    expect((await download).suggestedFilename()).toBe("내-종목-시험일정.ics");

    await myExams.getByRole("button", { name: "전기기사 즐겨찾기 해제" }).click();
    await expect(myExams.getByRole("link", { name: "전기기사" })).toHaveCount(0);
  });

  test("저장된 값이 손상돼도 화면은 정상", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("cert-exam-schedule:favorites:v1", "{broken"));
    await page.goto("/");
    await expect(page.getByRole("main").getByRole("region", { name: /^내 종목/ })).toBeVisible();
  });
});
