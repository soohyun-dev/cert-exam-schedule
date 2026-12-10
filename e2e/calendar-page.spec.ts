import { expect, test, type Page } from "@playwright/test";

async function openCalendarAt(page: Page, seoulTime: string) {
  await page.clock.setFixedTime(new Date(`${seoulTime}+09:00`));
  await page.goto("/calendar");
}

const agendaItems = (page: Page) => page.getByTestId("agenda").getByRole("listitem");

test.describe("연간 달력", () => {
  test("오늘이 속한 달을 먼저 보여준다", async ({ page }) => {
    await openCalendarAt(page, "2026-01-13T10:00:00");
    await expect(page.getByRole("heading", { name: "2026년 1월" })).toBeVisible();
    await expect(page.getByText(/1월 전체 일정 \d+건/)).toBeVisible();
  });

  test("등급 필터: 기능사만 고르면 기능사 일정만", async ({ page }) => {
    await openCalendarAt(page, "2026-01-13T10:00:00");
    await page.getByRole("group", { name: "등급 필터" }).getByRole("button", { name: "기능사", exact: true }).click();

    const items = agendaItems(page);
    await expect(items.first()).toBeVisible();
    for (const text of await items.allTextContents()) expect(text).toContain("기능사");
  });

  test("날짜를 누르면 그날 일정만, 다시 누르면 전체", async ({ page }) => {
    await openCalendarAt(page, "2026-01-13T10:00:00");
    const day12 = page.getByRole("button", { name: /^1월 12\s?일/ });

    await day12.click();
    await expect(page.getByText(/1월 12일 일정 \d+건/)).toBeVisible();
    await expect(agendaItems(page).filter({ hasText: "필기 원서접수" }).first()).toBeVisible();

    await day12.click();
    await expect(page.getByText(/1월 전체 일정/)).toBeVisible();
  });

  test("다음 달로 이동, 첫 달에서는 이전 달 버튼 비활성", async ({ page }) => {
    await openCalendarAt(page, "2026-01-13T10:00:00");
    await expect(page.getByRole("button", { name: "이전 달" })).toBeDisabled();

    await page.getByRole("button", { name: "다음 달" }).click();
    await expect(page.getByRole("heading", { name: "2026년 2월" })).toBeVisible();
  });
});

test("소개 페이지: 데이터 출처·갱신 주기·면책", async ({ page }) => {
  await page.goto("/about");
  for (const heading of ["데이터 출처", "갱신 주기", "면책 안내", "개인정보"]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await expect(page.getByText(/한국산업인력공단 공식 데이터/)).toBeVisible();
  await expect(page.getByRole("link", { name: "contact@exammoa.kr" }).filter({ visible: true }).first()).toHaveAttribute("href", "mailto:contact@exammoa.kr");
});
