import { expect, test } from "@playwright/test";
import { examAwaitingNextYear } from "./homeData";

// 정보처리기사 2026 일정 기준: 3월 1일이면 2회(필기 접수 4.20~)가 남아 있고, 12월엔 올해 회차가 모두 끝남
const BEFORE_ROUND_2 = new Date("2026-03-01T10:00:00+09:00");
const AFTER_ALL_ROUNDS = new Date("2026-12-11T10:00:00+09:00");

/*
 * 홈 안내 시트는 두 번째 방문부터, 그리고 합격발표·접수 마감 임박 같은 다른 알림이 없는 날에만 뜬다.
 * 스냅샷 일정이 모두 끝난 먼 날짜(2028년 중순)는 홈에 알릴 일이 없어 시트 조건만 확인할 수 있다.
 */
const QUIET_DAY = new Date("2028-06-15T10:00:00+09:00");
const BASE_URL = "http://localhost:3123";
const secondVisit = { cookies: [], origins: [{ origin: BASE_URL, localStorage: [{ name: "cert-exam-schedule:visits:v1", value: "1" }] }] };

test.describe("홈 안내 시트: 첫 방문", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("첫 방문엔 뜨지 않는다", async ({ page }) => {
    await page.clock.setFixedTime(QUIET_DAY);
    await page.goto("/");
    await page.waitForTimeout(2000);
    await expect(page.getByRole("dialog", { name: /질문 3개로/ })).toHaveCount(0);
  });
});

test.describe("홈 안내 시트: 두 번째 방문", () => {
  test.use({ storageState: secondVisit });

  test("잠시 뒤 올라오고, 다시 보지 않기를 누르면 다시 뜨지 않는다", async ({ page }) => {
    await page.clock.setFixedTime(QUIET_DAY);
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
    await page.clock.setFixedTime(QUIET_DAY);
    await page.goto("/");
    await page.getByRole("link", { name: "내 일정 찾아보기" }).click();
    await expect(page).toHaveURL(/\/finder/);
    await expect(page.getByRole("heading", { name: "어떤 자격증을 준비하세요?" })).toBeVisible();
  });

  test("합격발표 배너가 있는 날엔 띄우지 않는다 (상단 알림은 하나만)", async ({ page }) => {
    // 2026-12-11: 기술사·기사·기능사 최종 합격발표
    await page.clock.setFixedTime(AFTER_ALL_ROUNDS);
    await page.goto("/");
    await expect(page.getByText(/오늘 합격발표/)).toBeVisible();
    await page.waitForTimeout(2000);
    await expect(page.getByRole("dialog", { name: /질문 3개로/ })).toHaveCount(0);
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
  // 내년 공고 여부는 데이터에 따라 바뀌므로, 올해가 끝났고 내년은 공고 전인 종목을 스냅샷에서 고른다
  const exam = examAwaitingNextYear();
  test.skip(!exam, "내년 공고를 기다리는 종목이 없음");
  await page.clock.setFixedTime(new Date(`${exam!.dayAfterYear}T10:00:00+09:00`));
  await page.goto("/finder?exam=" + encodeURIComponent(exam!.slug));
  await expect(page.getByText(/\d{4}년 일정은 아직 공고 전이에요/)).toBeVisible();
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
