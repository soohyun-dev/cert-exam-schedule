import { expect, test, type Page } from "@playwright/test";

async function openHomeAt(page: Page, seoulTime: string) {
  await page.clock.setFixedTime(new Date(`${seoulTime}+09:00`));
  await page.goto("/");
}

test.describe("메인", () => {
  test("접수 중인 시험을 마감 D-day와 함께 보여준다", async ({ page }) => {
    // 기사 1회 필기 원서접수 01.12~01.15
    await openHomeAt(page, "2026-01-13T10:00:00");

    const openSection = page.getByRole("region", { name: "지금 원서접수 중" });
    const engineerCard = openSection.getByTestId("round-group").filter({ hasText: "기사·산업기사 2026년 제1회" });
    await expect(engineerCard).toContainText("필기 원서접수");
    await expect(engineerCard).toContainText("마감 D-2");
    await expect(engineerCard.getByRole("link", { name: "정보처리기사" })).toBeVisible();
  });

  test("자격 구분 탭으로 국가기술·전문자격을 나눠 본다", async ({ page }) => {
    // 공인노무사 2026 제35회 1차 원서접수 03.30~04.03
    await openHomeAt(page, "2026-03-31T10:00:00");
    const openSection = page.getByRole("region", { name: "지금 원서접수 중" });
    const laborCard = openSection.getByTestId("round-group").filter({ hasText: "공인노무사 2026년 제35회" });
    const tabs = page.getByRole("tablist", { name: "자격 구분" });
    await expect(laborCard).toContainText("1차 원서접수");

    await tabs.getByRole("tab", { name: "전문자격" }).click();
    await expect(laborCard).toBeVisible();
    await expect(openSection.getByTestId("round-group").filter({ hasText: /기사|기능사/ })).toHaveCount(0);

    await tabs.getByRole("tab", { name: "국가기술" }).click();
    await expect(laborCard).toHaveCount(0);
  });

  test("메인 바로가기에 인기 전문자격", async ({ page }) => {
    await openHomeAt(page, "2026-12-08T12:00:00");
    await page.getByRole("link", { name: "공인중개사", exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("공인중개사");
  });

  test("이번 달 시험 섹션 제목에 현재 월을 쓴다", async ({ page }) => {
    await openHomeAt(page, "2026-05-10T10:00:00");
    await expect(page.getByRole("heading", { name: /^5월 시험/ })).toBeVisible();
  });

  test("초성 검색 후 Enter로 종목 상세로 이동", async ({ page }) => {
    await openHomeAt(page, "2026-12-08T12:00:00");

    const search = page.getByRole("combobox", { name: "종목 검색" });
    await search.fill("ㅈㄱㄱㅅ");
    await expect(page.getByRole("option").first()).toContainText("전기기사");
    await search.press("Enter");

    await expect(page).toHaveURL(new RegExp(`/exam/${encodeURIComponent("전기기사")}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/전기기사 시험일정/);
  });

  test("줄임말 검색: 정처기 → 정보처리기사", async ({ page }) => {
    await openHomeAt(page, "2026-12-08T12:00:00");

    await page.getByRole("combobox", { name: "종목 검색" }).fill("정처기");
    await page.getByRole("option").first().click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/정보처리기사 시험일정/);
  });

  test("검색 결과가 없으면 안내", async ({ page }) => {
    await openHomeAt(page, "2026-12-08T12:00:00");
    await page.getByRole("combobox", { name: "종목 검색" }).fill("없는종목명");
    await expect(page.getByText("에 맞는 종목이 없습니다")).toBeVisible();
  });
});

test("합격발표 당일에는 홈 맨 위에 발표 배너", async ({ page }) => {
  // 기사 1회 최종 합격발표 06.05
  await openHomeAt(page, "2026-06-05T10:00:00");
  const banner = page.getByRole("region", { name: "오늘 합격발표" });
  await expect(banner).toContainText("기사·산업기사 제1회 최종 합격발표");
  await expect(banner.getByRole("link", { name: /큐넷에서 확인/ })).toHaveAttribute("href", /q-net\.or\.kr/);
});

test.describe("모바일 탭바", () => {
  test.skip(({ isMobile }) => !isMobile, "모바일 전용");

  test("홈·달력·순위·내 종목·더보기, 상단 검색은 검색창으로 바로", async ({ page }) => {
    await page.goto("/");
    const tabs = page.getByRole("navigation", { name: "주 메뉴" }).filter({ visible: true });
    await expect(tabs.getByRole("listitem")).toHaveText(["홈", "달력", "순위", "내 종목", "더보기"]);
    await page.getByRole("button", { name: "종목 검색" }).click();
    await expect(page.getByRole("complementary", { name: "사이드바" }).getByRole("combobox")).toBeFocused();
  });
});

test("회차 카드의 '외 N개 종목 보기'를 누르면 나머지 종목이 펼쳐진다", async ({ page }) => {
  await openHomeAt(page, "2026-01-05T10:00:00");
  // 펼치면 버튼이 사라지므로, 버튼이 있는 카드를 순서(nth)로 고정해 둔다
  const cards = page.locator("[data-testid=round-group]");
  const index = await cards.evaluateAll((elements) => elements.findIndex((element) => /외 \d+개 종목 보기/.test(element.textContent ?? "")));
  const card = cards.nth(index);
  const button = card.getByRole("button", { name: /외 \d+개 종목 보기/ });
  const otherCount = Number((await button.textContent())!.match(/\d+/)![0]);
  const shown = await card.getByRole("link").count();
  await button.click();
  await expect(card.getByRole("link")).toHaveCount(shown + otherCount);
  await card.getByRole("button", { name: "접기" }).click();
  await expect(card.getByRole("link")).toHaveCount(shown);
});
