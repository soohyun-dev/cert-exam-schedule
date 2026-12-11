import { expect, test, type Page } from "@playwright/test";

/** 메인에서 보이는 연도별 시험일정 링크. 모바일은 홈에서 감췄으므로 메뉴 서랍을 열어 찾는다 */
async function seasonLinkFromHome(page: Page) {
  await page.goto("/");
  const menuButton = page.getByRole("button", { name: "메뉴 열기" });
  if (await menuButton.isVisible()) await menuButton.click();
  return page.getByRole("link", { name: /^\d{4} 시험일정$/ }).filter({ visible: true }).first();
}

test.describe("연도별 시험일정", () => {
  test("메인 → 연도 페이지 → 등급 페이지로 이동하고, 등급마다 정기 회차나 공고 전 안내가 보인다", async ({ page }) => {
    const yearLink = await seasonLinkFromHome(page);
    const yearLabel = (await yearLink.textContent())!.slice(0, 4);
    await yearLink.click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${yearLabel} 자격증 시험일정`);
    await expect(page.getByRole("heading", { name: "등급별 시험일정" })).toBeVisible();

    await page.getByRole("link", { name: /^기사/ }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${yearLabel} 기사 시험일정`);
    await expect(page.getByRole("link", { name: "기사", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(/정기 시험 \d+회|아직 공고 전입니다/).first()).toBeVisible();
  });

  test("기능사 페이지는 상시 시험 종목을 따로 모아 종목 페이지로 연결한다", async ({ page }) => {
    await (await seasonLinkFromHome(page)).click();
    // 홈에도 "기능사 N개 종목" 카드가 있어, 연도 페이지에 도착한 뒤에 누른다
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/자격증 시험일정$/);
    await page.getByRole("link", { name: /^기능사/ }).first().click();
    const continuous = page.getByRole("region", { name: /상시 시험/ });
    await expect(continuous.getByRole("link", { name: /제빵기능사/ })).toHaveAttribute("href", `/exam/${encodeURIComponent("제빵기능사")}`);
  });

  test("종목 페이지에서 같은 등급의 연도별 시험일정으로 이동한다", async ({ page }) => {
    await page.goto(`/exam/${encodeURIComponent("정보처리기사")}`);
    const links = page.getByRole("navigation", { name: "기사 전체 시험일정" }).getByRole("link");
    await expect(links.first()).toHaveText(/^\d{4} 기사 시험일정/);
    await links.first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^\d{4} 기사 시험일정$/);
  });

  test("월별 원서접수: 맨 위에 지금 할 일, 달을 고르면 그 달만 보인다", async ({ page }) => {
    await (await seasonLinkFromHome(page)).click();

    await expect(page.getByText(/지금 접수 중|다음 원서접수까지|원서접수는 모두 끝났어요/).first()).toBeVisible();
    const months = page.getByRole("group", { name: "월 선택" }).getByRole("button", { disabled: false });
    const target = months.last();
    const label = (await target.textContent())!.match(/^\d+월/)![0];
    await target.click();
    await expect(target).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: new RegExp(`^${label} 원서접수`) })).toBeVisible();
    await expect(page.getByRole("region", { name: /원서접수 \d+건/ }).filter({ visible: true })).toHaveCount(1);
  });

  test("월별 원서접수 페이지: 연도 페이지에서 한 달만 따로 보고 이웃 달로 이동", async ({ page }) => {
    await (await seasonLinkFromHome(page)).click();
    const monthLink = page.getByRole("link", { name: /^\d+월만 보기/ }).filter({ visible: true }).first();
    const month = (await monthLink.textContent())!.match(/^\d+/)![0];
    await monthLink.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(new RegExp(`^\\d{4}년 ${month}월 자격증 시험일정$`));
    await expect(page.getByRole("region", { name: new RegExp(`^${month}월 원서접수 \\d+$`) }).getByRole("link").first()).toBeVisible();
    // "12월 자격증 시험", "합격자 발표 일정" 검색용: 그달 시험·발표 건수가 제목에
    await expect(page).toHaveTitle(new RegExp(`${month}월 자격증 시험일정 \\| 원서접수 \\d+건·시험 \\d+건·합격발표 \\d+건`));
    const neighbor = page.getByRole("navigation", { name: "다른 달" }).getByRole("link").last();
    await expect(neighbor).toBeVisible();
  });
});

test("분야별 자격증: 전체 종목 → 분야 목록 → 분야 페이지(등급 사다리) → 종목, 종목 페이지에서 분야로 돌아감", async ({ page }) => {
  await page.goto("/exams");
  await page.getByRole("link", { name: /분야별로 보기/ }).click();
  await page.getByRole("link", { name: /^전기·전자/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^전기·전자 자격증 \d+개$/);
  const summary = page.getByRole("region", { name: /전기·전자 분야 \d+년 요약/ });
  await expect(summary).toContainText("분야 전체 응시자");
  await expect(summary.getByRole("link", { name: /합격률 가장 높은/ })).toBeVisible();
  const ladder = page.getByRole("navigation", { name: "등급 바로가기" });
  await expect(ladder.getByRole("link").first()).toHaveText(/^기능사/);
  await page.getByRole("region", { name: "전기·전자 기사" }).getByRole("link", { name: /^전기기사/ }).click();
  await expect(page).toHaveURL(new RegExp(`/exam/${encodeURIComponent("전기기사")}$`));
  await page.getByRole("link", { name: /^전기\.전자/ }).first().click();
  await expect(page).toHaveURL(/\/field\//);
});
