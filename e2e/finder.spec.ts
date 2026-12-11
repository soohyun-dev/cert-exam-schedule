import { expect, test } from "@playwright/test";

// 정보처리기사 2026 일정 기준: 3월 1일이면 2회(필기 접수 4.20~)가 남아 있고, 12월엔 올해 회차가 모두 끝남
const BEFORE_ROUND_2 = new Date("2026-03-01T10:00:00+09:00");
const AFTER_ALL_ROUNDS = new Date("2026-12-11T10:00:00+09:00");

test.describe("홈 안내 시트", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("잠시 뒤 올라오고, 다시 보지 않기를 누르면 다시 뜨지 않는다", async ({ page }) => {
    await page.goto("/");
    const sheet = page.getByRole("dialog", { name: /질문 3개로/ });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: "다시 보지 않기" }).click();
    await expect(sheet).toBeHidden();
    await page.reload();
    await page.waitForTimeout(1800);
    await expect(sheet).toBeHidden();
  });

  test("보러 가기를 누르면 일정 찾기로 간다", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "내 일정 찾아보기" }).click();
    await expect(page).toHaveURL(/\/finder/);
    await expect(page.getByRole("heading", { name: "어떤 자격증을 준비하세요?" })).toBeVisible();
  });
});

test("일정 찾기: 종목 → 시기 → 준비 기간 → 추천 회차", async ({ page }) => {
  await page.clock.setFixedTime(BEFORE_ROUND_2);
  await page.goto("/finder");
  await page.getByRole("searchbox").fill("정보처리기사");
  await page.getByRole("button", { name: /^정보처리기사/ }).click();
  await expect(page.getByRole("heading", { name: /필기 시험, 언제 보고 싶으세요/ })).toBeVisible();
  await page.getByRole("button", { name: /가장 빨리/ }).click();
  await page.getByRole("button", { name: /^1개월/ }).click();
  await expect(page.getByRole("heading", { name: "이 회차를 추천해요" })).toBeVisible();
  await expect(page.getByText("2026년 제2회").first()).toBeVisible();
  await page.getByRole("button", { name: "이전 단계" }).click();
  await expect(page.getByRole("heading", { name: "준비 기간은 얼마나 잡을까요?" })).toBeVisible();
});

test("남은 회차가 없으면 내년 예상 시기와 알림 받기", async ({ page }) => {
  await page.clock.setFixedTime(AFTER_ALL_ROUNDS);
  await page.goto("/finder?exam=" + encodeURIComponent("정보처리기사"));
  await expect(page.getByText("2027년 일정은 아직 공고 전이에요")).toBeVisible();
  await expect(page.getByText("참고·예상 (공고 전)")).toBeVisible();
  await expect(page.getByRole("link", { name: "공고되면 알림 받기" })).toBeVisible();
});

test("사이드바를 끝까지 스크롤해도 본문은 그대로", async ({ page, isMobile }) => {
  test.skip(isMobile, "데스크톱 고정 사이드바");
  await page.goto("/exam/" + encodeURIComponent("정보처리기사"));
  const nav = page.getByRole("navigation", { name: "주 메뉴" }).first();
  await nav.hover();
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 800);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
