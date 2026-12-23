import { expect, test, type Page } from "@playwright/test";
import { examAwaitingNextYear } from "./homeData";

const ELECTRICAL_ENGINEER = `/exam/${encodeURIComponent("전기기사")}`;

/** 브라우저 시계를 서울 시각으로 고정하고 페이지를 연다 */
async function openAt(page: Page, path: string, seoulTime: string) {
  await page.clock.setFixedTime(new Date(`${seoulTime}+09:00`));
  await page.goto(path);
}

/** 2026년 회차표에서 화면 크기에 따라 보이는 쪽(모바일 카드 / 표)의 첫 회차 상태 배지 (올해가 끝나면 내년 표가 먼저 나와서 해를 정해 찾는다) */
function firstRoundBadge(page: Page) {
  return page.locator('section[aria-labelledby="year-2026"] [data-badge]:visible').first();
}

test.describe("종목 상세 – 전기기사", () => {
  test("실제 데이터로 2026년 회차별 일정을 보여준다", async ({ page }) => {
    await openAt(page, ELECTRICAL_ENGINEER, "2026-12-08T12:00:00");

    // 제목 연도는 빌드 날 기준(seo/searchYear): 2026 회차가 다 끝나면 2027(공고 전이면 "2027 예상·2026")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^전기기사 시험일정 (2026|2027|2027 예상·2026)$/);
    await expect(page).toHaveTitle(/전기기사 시험일정 (2026|2027|2027 예상·2026)/);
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
    // 스냅샷에 담긴 어느 해보다 먼 날 (내년 공고 여부와 상관없이 남은 일정이 없음)
    await openAt(page, ELECTRICAL_ENGINEER, "2030-01-01T09:00:00");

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

test("응시 현황에는 작년 합격률 구간이 보이고, 검색 결과에는 보이지 않는다", async ({ page }) => {
  await page.goto(ELECTRICAL_ENGINEER);
  await expect(page.getByRole("region", { name: /응시 현황/ }).getByText(/^합격률 (낮음|보통|높음)$/)).toBeVisible();
  // 모바일은 종목 페이지에 검색창이 바로 보이지 않으므로 메인 검색창으로
  await page.goto("/");
  const search = page.getByRole("combobox").filter({ visible: true }).first();
  await search.fill("전기기사");
  const option = page.getByRole("option").filter({ hasText: "전기기사" }).first();
  await expect(option).toBeVisible();
  await expect(option).not.toContainText("합격률");
});

test("모바일: 머리 버튼이 지나가면 아래 행동 바(내리는 동안 숨김, 올리면 보임), 알림 받기는 알림 카드로", async ({ page, isMobile }) => {
  test.skip(!isMobile, "모바일 전용");
  await page.goto(ELECTRICAL_ENGINEER);
  const bar = page.getByRole("toolbar", { name: "종목 바로 하기" });
  await expect(bar).toHaveCount(0);

  await page.getByRole("heading", { name: /회차별 일정/ }).first().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 800);
  // 읽으며 내려가는 중에는 본문을 가리지 않게 숨는다
  await expect(bar).toHaveCount(0);
  await page.mouse.wheel(0, -200);
  await expect(bar).toBeVisible();
  await bar.getByRole("link", { name: /알림 받기/ }).click();
  await expect(page.getByRole("heading", { name: "이 시험 알림 받기" })).toBeInViewport();
});

const ROUND_FEED = new RegExp(`/api/ics-round/${encodeURIComponent("전기기사")}/2026-1/`);

async function openAlertCard(page: Page, seoulTime: string) {
  // 2026-01-05: 전기기사 다가오는 회차는 2026년 제1회
  await page.clock.setFixedTime(new Date(`${seoulTime}+09:00`));
  await page.goto(ELECTRICAL_ENGINEER);
  return page.getByRole("region", { name: "이 시험 알림 받기" });
}

test("알림 받기: 다가오는 회차, 안드로이드는 앱 설치 알림 + 캘린더 파일, 데스크톱은 캘린더 구독", async ({ page, isMobile }) => {
  const card = await openAlertCard(page, "2026-01-05T10:00:00");
  await expect(card).toContainText("2026년 제1회 원서접수 시작·마감");
  if (isMobile) {
    await expect(card).toContainText("휴대폰 알림을 받을 수 있어요");
    await expect(card.getByRole("link", { name: /\.ics 파일로 캘린더에 넣기/ })).toHaveAttribute("href", ROUND_FEED);
  } else {
    await expect(card.getByRole("link", { name: "캘린더로 알림 받기" })).toHaveAttribute("href", new RegExp(`^webcal://.+${ROUND_FEED.source}`));
  }

  // 올해 회차가 다 끝났고 내년 공고 전: 종목 전체 피드("공고되면 자동으로")
  await page.clock.setFixedTime(new Date("2027-12-31T10:00:00+09:00"));
  await page.reload();
  await expect(card).toContainText("다음 일정이 공고되면 자동으로");
  await expect(card.getByRole("link").last()).toHaveAttribute("href", new RegExp(`/api/ics/${encodeURIComponent("전기기사")}$`));
});

test.describe("아이폰", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });

  test("알림 받기는 아이폰 캘린더 구독 한 번", async ({ page }) => {
    const card = await openAlertCard(page, "2026-01-05T10:00:00");
    await expect(card.getByRole("link", { name: "아이폰 캘린더로 알림 받기" })).toHaveAttribute("href", new RegExp(`^webcal://.+${ROUND_FEED.source}`));
    await expect(card).toContainText("알림 제거");
  });
});

test("앱 알림용 종목별 알림 파일", async ({ request }) => {
  const response = await request.get(`/api/alerts/${encodeURIComponent("전기기사")}`);
  expect(response.headers()["content-type"]).toContain("application/json");
  const alerts: { key: string; date: string; roundKey: string; message: string }[] = await response.json();
  for (const item of alerts) expect(item.message).toContain("전기기사");
});

test("알림·캘린더 구독은 카드 하나: 바로 받는 버튼 하나, 직접 고르기는 접혀 있다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-05T10:00:00+09:00"));
  await page.goto(ELECTRICAL_ENGINEER);
  await expect(page.getByRole("heading", { name: "캘린더에 추가" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "이 시험 알림 받기" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "캘린더 구독" })).toBeHidden();
});

test("필기 면제 기간: 합격 회차를 고르면 면제 끝나는 날과 그 안의 실기 회차", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-11T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  const section = page.locator("#written-exemption");
  await section.getByRole("button", { name: /2026년 제3회/ }).click();
  await expect(section.getByText("2028년 9.9(토) 무렵")).toBeVisible();
  await expect(section.getByRole("listitem").filter({ hasText: "2027년 제1회" })).toContainText("실기 접수");
});

test("필기 면제 기간: 내년이 공고 전이면 내년 실기 회차는 예상", async ({ page }) => {
  const exam = examAwaitingNextYear({ technicalOnly: true });
  test.skip(!exam, "내년 공고를 기다리는 국가기술자격 종목이 없음");
  await page.clock.setFixedTime(new Date(`${exam!.dayAfterYear}T10:00:00+09:00`));
  await page.goto(`/exam/${encodeURIComponent(exam!.slug)}`);
  const section = page.locator("#written-exemption");
  await section.getByRole("button").first().click();
  await expect(section.getByRole("listitem").filter({ hasText: "예상" }).first()).toBeVisible();
});

test("필기 면제 기간 계산은 국가기술자격에만", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("공인노무사")}`);
  await expect(page.getByRole("heading", { name: "필기 면제 기간 계산" })).toHaveCount(0);
});

test("큰 글씨 보기: 켜면 본문이 커지고 새로고침해도 유지된다", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  const button = page.getByRole("button", { name: "큰 글씨로 보기" }).locator("visible=true");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("main")!).zoom)).toBe("1.15");
});

test("국가전문자격 종목 페이지에 결격사유 (공식 데이터, 접어 둠)", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("공인노무사")}`);
  const section = page.getByRole("region", { name: "공인노무사 결격사유" });
  await section.getByText(/결격사유 \d+가지 보기/).click();
  await expect(section.getByRole("listitem").first()).toHaveText("미성년자");
});

test("결격사유 데이터가 없는 종목(국가기술자격)에는 칸이 없다", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  await expect(page.getByRole("heading", { name: /결격사유/ })).toHaveCount(0);
});

test("섹션 칩을 누르면 그 섹션으로 내려가고, 보고 있는 칩이 표시된다", async ({ page }) => {
  await page.goto(ELECTRICAL_ENGINEER);
  const nav = page.getByRole("navigation", { name: "이 페이지 섹션" });
  await nav.getByRole("link", { name: "자주 묻는 질문" }).click();
  await expect(page.getByRole("heading", { name: /자주 묻는 질문/ })).toBeInViewport();
  await expect(nav.getByRole("link", { name: "자주 묻는 질문" })).toHaveAttribute("aria-current", "location");
  await expect(page).toHaveURL(/#faq$/);
});

test("섹션 칩은 그 종목에 있는 섹션만 (국가전문자격은 필기 면제·응시 현황 없음, 결격사유 있음)", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("공인노무사")}`);
  const nav = page.getByRole("navigation", { name: "이 페이지 섹션" });
  await expect(nav.getByRole("link", { name: "결격사유" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "필기 면제" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "응시 현황" })).toHaveCount(0);
});

test("응시 현황에 작년 거주지별 접수자 상위 지역", async ({ page }) => {
  await page.goto(ELECTRICAL_ENGINEER);
  const card = page.getByRole("heading", { name: /거주지별 접수자/ });
  await expect(card).toBeVisible();
  await expect(page.getByRole("region", { name: /응시 현황/ }).getByRole("listitem").filter({ hasText: /서울|경기/ }).first()).toBeVisible();
});

test("시험 과목·합격 기준: 공단 자격정보의 필기·실기 과목과 칩으로 이동", async ({ page }) => {
  await page.goto(ELECTRICAL_ENGINEER);
  await page.getByRole("navigation", { name: /섹션/ }).getByRole("link", { name: "시험 과목" }).click();
  const section = page.getByRole("region", { name: "전기기사 시험 과목·합격 기준" });
  await expect(section).toBeInViewport();
  await expect(section).toContainText("전기자기학");
  await expect(section).toContainText("과목당 40점 이상");
});
