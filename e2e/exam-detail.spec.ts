import { expect, test, type Page } from "@playwright/test";

const ELECTRICAL_ENGINEER = `/exam/${encodeURIComponent("전기기사")}`;

/** 브라우저 시계를 서울 시각으로 고정하고 페이지를 연다 */
async function openAt(page: Page, path: string, seoulTime: string) {
  await page.clock.setFixedTime(new Date(`${seoulTime}+09:00`));
  await page.goto(path);
}

/** 화면 크기에 따라 보이는 쪽(모바일 카드 / 표)의 첫 회차 상태 배지 */
function firstRoundBadge(page: Page) {
  return page.locator("[data-badge]:visible").nth(1); // 0번은 '다음 일정' 카드의 배지
}

test.describe("종목 상세 – 전기기사", () => {
  test("실제 데이터로 2026년 회차별 일정을 보여준다", async ({ page }) => {
    await openAt(page, ELECTRICAL_ENGINEER, "2026-12-08T12:00:00");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("전기기사 시험일정 2026");
    await expect(page).toHaveTitle(/전기기사 시험일정 2026/);
    await expect(page.getByText("1.12(월) ~ 1.15(목)").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText("마지막 갱신:")).toBeVisible();
    await expect(page.getByRole("link", { name: /큐넷에서 공고 원문 보기/ })).toBeVisible();
  });

  test("접수 마감 당일 23:59에는 '필기 접수 중'과 D-DAY", async ({ page }) => {
    await openAt(page, ELECTRICAL_ENGINEER, "2026-01-15T23:59:00");

    await expect(page.getByTestId("dday")).toHaveText("D-DAY");
    await expect(page.getByTestId("next-event")).toContainText("필기 원서접수 마감");
    await expect(firstRoundBadge(page)).toHaveText("필기 접수 중");
  });

  test("다음 날 00:00이 되면 '필기 마감', 다음 일정은 추가접수 D-8", async ({ page }) => {
    await openAt(page, ELECTRICAL_ENGINEER, "2026-01-16T00:00:00");

    await expect(page.getByTestId("dday")).toHaveText("D-8");
    await expect(page.getByTestId("next-event")).toContainText("필기 추가접수 시작");
    await expect(firstRoundBadge(page)).toHaveText("필기 마감");
  });

  test("남은 일정이 없으면 안내 문구를 보여준다", async ({ page }) => {
    await openAt(page, ELECTRICAL_ENGINEER, "2026-12-20T09:00:00");

    await expect(page.getByTestId("next-event")).toContainText("남은 일정이 없습니다");
  });
});

test("없는 종목은 404", async ({ page }) => {
  const response = await page.goto(`/exam/${encodeURIComponent("없는종목")}`);
  expect(response?.status()).toBe(404);
});

test("다음 자격증: 같은 줄기 등급을 낮은 등급부터, 지금 종목은 표시만", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("전기산업기사")}`);
  const section = page.getByRole("region", { name: "다음 자격증·같은 분야 종목" });
  const ladder = section.getByRole("list").first();
  await expect(ladder.getByRole("listitem")).toHaveText([/전기기능사/, /전기산업기사/, /전기기사/, /전기기능장/]);
  await expect(ladder.getByText("전기산업기사")).toHaveAttribute("aria-current", "page");
  await ladder.getByRole("link", { name: "전기기사" }).click();
  await expect(page).toHaveURL(new RegExp(`/exam/${encodeURIComponent("전기기사")}$`));
});

test("검색 결과와 응시 현황에 작년 합격률 구간(낮음·보통·높음)이 보인다", async ({ page }) => {
  await page.goto(ELECTRICAL_ENGINEER);
  await expect(page.getByRole("region", { name: /응시 현황/ }).getByText(/^합격률 (낮음|보통|높음)$/)).toBeVisible();
  // 모바일은 종목 페이지에 검색창이 바로 보이지 않으므로 메인 검색창으로
  await page.goto("/");
  const search = page.getByRole("combobox").filter({ visible: true }).first();
  await search.fill("전기기사");
  await expect(page.getByRole("option").filter({ hasText: "전기기사" }).first()).toContainText(/합격률 (낮음|보통|높음)/);
});

test("모바일: 머리 버튼이 지나가면 아래 행동 바, 캘린더에 추가는 캘린더 칸으로", async ({ page, isMobile }) => {
  test.skip(!isMobile, "모바일 전용");
  await page.goto(ELECTRICAL_ENGINEER);
  const bar = page.getByRole("toolbar", { name: "종목 바로 하기" });
  await expect(bar).toHaveCount(0);

  await page.getByRole("heading", { name: /회차별 일정/ }).first().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 800);
  await expect(bar).toBeVisible();
  await bar.getByRole("link", { name: "캘린더에 추가" }).click();
  await expect(page.getByRole("heading", { name: "캘린더에 추가" })).toBeInViewport();
});
