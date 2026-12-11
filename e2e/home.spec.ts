import { expect, test, type Page } from "@playwright/test";
import { daysBetween, formatDday } from "../src/lib/schedule/date";
import { roundNameOf, roundTitleOf } from "../src/lib/schedule/roundName";
import { engineerRoundsOnHome } from "./homeData";

async function openHomeAt(page: Page, seoulTime: string) {
  await page.clock.setFixedTime(new Date(`${seoulTime}+09:00`));
  await page.goto("/");
}

test.describe("메인", () => {
  test("접수 중인 시험을 마감 D-day와 함께 보여준다", async ({ page }) => {
    const round = engineerRoundsOnHome().find((r) => r.writtenReg);
    test.skip(!round, "홈에 남은 기사 회차가 없음 (내년 일정 공고 전)");
    const { start, end } = round!.writtenReg!;
    await openHomeAt(page, `${start}T10:00:00`);

    const openSection = page.getByRole("region", { name: "지금 원서접수 중" });
    const engineerCard = openSection.getByTestId("round-group").filter({ hasText: `기사·산업기사 ${roundTitleOf(round!.year, round!.round)}` });
    await expect(engineerCard).toContainText("필기 원서접수");
    await expect(engineerCard).toContainText(`마감 ${formatDday(daysBetween(start, end))}`);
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

  test("요약 타일을 누르면 그 목록 하나만 아래에 보여 준다", async ({ page }) => {
    // 공인노무사 1차 접수 중 → 처음엔 접수 중 목록
    await openHomeAt(page, "2026-03-31T10:00:00");
    await expect(page.getByRole("region", { name: "지금 원서접수 중" })).toBeVisible();
    await expect(page.getByRole("region", { name: "다가오는 접수" })).toHaveCount(0);
    const upcomingTile = page.getByRole("button", { name: /다가오는 접수/ });
    await upcomingTile.click();
    await expect(upcomingTile).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("region", { name: "다가오는 접수" })).toBeVisible();
    await expect(page.getByRole("region", { name: "지금 원서접수 중" })).toHaveCount(0);
  });

  test("메인 바로가기에 인기 전문자격", async ({ page }) => {
    await openHomeAt(page, "2026-12-08T12:00:00");
    await page.getByRole("link", { name: "공인중개사", exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("공인중개사");
  });

  test("이번 달 시험 섹션 제목에 현재 월을 쓴다", async ({ page }) => {
    await openHomeAt(page, "2026-05-10T10:00:00");
    await page.getByRole("button", { name: /5월 시험/ }).click();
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
  const round = engineerRoundsOnHome().find((r) => r.finalPass);
  test.skip(!round, "홈에 남은 기사 회차가 없음 (내년 일정 공고 전)");
  await openHomeAt(page, `${round!.finalPass}T10:00:00`);
  const banner = page.getByRole("region", { name: "오늘 합격발표" });
  await expect(banner).toContainText(`기사·산업기사 ${roundNameOf(round!.round)} 최종 합격발표`);
  await expect(banner.getByRole("link", { name: /큐넷에서 확인/ })).toHaveAttribute("href", /q-net\.or\.kr/);
});

test("필기 발표 날 배너는 두 갈래: 필기 붙었어요 → 종목을 고르면 그 종목의 면제 기간 계산으로", async ({ page }) => {
  const round = engineerRoundsOnHome().find((r) => r.writtenPass);
  test.skip(!round, "홈에 남은 기사 회차가 없음 (내년 일정 공고 전)");
  await openHomeAt(page, `${round!.writtenPass}T10:00:00`);
  const banner = page.getByRole("region", { name: "오늘 합격발표" });
  await expect(banner.getByRole("link", { name: /다음 회차 알림 받기/ })).toHaveAttribute("href", "/finder");
  await banner.getByRole("link", { name: /필기 붙었어요/ }).click();

  await page.getByRole("combobox", { name: "필기 합격한 종목" }).fill("정처기");
  await page.getByRole("option").first().click();
  // 그 자리에서 합격 회차를 고르면 면제가 끝나는 날, 자세히는 종목 페이지로
  await expect(page.getByText("언제 정보처리기사 필기에 합격했나요?")).toBeVisible();
  await page.getByRole("button", { name: /발표/ }).first().click();
  await expect(page.getByText("면제가 끝나는 날", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /정보처리기사 페이지에서/ }).click();
  await expect(page).toHaveURL(new RegExp(`/exam/${encodeURIComponent("정보처리기사")}#written-exemption$`));
  await expect(page.getByRole("heading", { name: "필기 면제 기간 계산" })).toBeInViewport();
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
  const round = engineerRoundsOnHome().find((r) => r.writtenReg);
  test.skip(!round, "홈에 남은 기사 회차가 없음 (내년 일정 공고 전)");
  await openHomeAt(page, `${round!.writtenReg!.start}T10:00:00`);
  // 펼치면 버튼이 사라지므로, 버튼이 있는 카드를 순서(nth)로 고정해 둔다
  const cards = page.locator("[data-testid=round-group]");
  // 카드는 오늘 날짜로 클라이언트에서 그리므로, 버튼이 나타난 뒤에 순서를 잰다(그 전에 재면 -1)
  await expect(cards.getByRole("button", { name: /외 \d+개 종목 보기/ }).first()).toBeVisible();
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

test("전체 종목 페이지: 홈의 등급 카드에서 들어가 모든 종목으로 갈 수 있다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^기능사\s*\d+개 종목/ }).click();
  await expect(page).toHaveURL(/\/exams#grade-/);
  await expect(page.getByRole("heading", { level: 1, name: "전체 자격증 종목" })).toBeVisible();
  await page.getByRole("link", { name: "지게차운전기능사", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("지게차운전기능사");
});
