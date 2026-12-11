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

  test("내 종목만: 즐겨찾기한 종목이 든 일정만, 내 종목이 없으면 버튼도 없다", async ({ page }) => {
    await openCalendarAt(page, "2026-01-13T10:00:00");
    await expect(page.getByRole("button", { name: /내 종목만/ })).toHaveCount(0);

    await page.addInitScript(() =>
      localStorage.setItem("cert-exam-schedule:favorites:v1", JSON.stringify([{ slug: "공인노무사", name: "공인노무사" }])),
    );
    await page.reload();
    const allCount = await agendaItems(page).count();
    await page.getByRole("button", { name: /내 종목만/ }).click();
    await expect(page.getByRole("button", { name: "★ 내 종목만" })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => agendaItems(page).count()).toBeLessThan(allCount);
    for (const text of await agendaItems(page).allTextContents()) expect(text).toContain("공인노무사");
  });

  test("모바일: 날짜를 누르면 아래 일정 목록으로 내려 준다", async ({ page, isMobile }) => {
    test.skip(!isMobile, "목록이 달력 아래에 있는 모바일만");
    await openCalendarAt(page, "2026-01-13T10:00:00");
    await page.getByRole("button", { name: /^1월 12\s?일/ }).click();
    await expect(page.getByRole("region", { name: "일정 목록" })).toBeInViewport();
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
