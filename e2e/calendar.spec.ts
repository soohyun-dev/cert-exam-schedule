import { expect, test, type Page } from "@playwright/test";
import { examWithUpcomingSchedule } from "./homeData";

const SLUG = encodeURIComponent("전기기사");

/** 내년 회차도 공고돼 있으면 회차 이름에 연도가 붙는다("2026년 제1회") */
const roundOf2026 = (round: string) => new RegExp(`^(2026년 )?${round}$`);

async function pickScope(page: Page, round: string, stage: string) {
  await page.getByRole("radiogroup", { name: "회차" }).getByRole("radio", { name: roundOf2026(round) }).click();
  await page.getByRole("radiogroup", { name: "시험" }).getByRole("radio", { name: stage, exact: true }).click();
}

/** 직접 고르는 구독은 알림 카드 안에 접혀 있다 */
async function openManualSubscribe(page: Page) {
  await page.getByText("회차·시험 직접 골라 구독").click();
}

const ROUND_FEED = (round: string, stage: string) => `/api/ics-round/${SLUG}/${round}/${encodeURIComponent(stage)}`;

async function textOf(download: import("@playwright/test").Download): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8").replace(/\r\n /g, "");
}

test.describe("회차·시험 직접 골라 구독 – 전기기사", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-03-01T12:00:00+09:00"));
    await page.goto(`/exam/${SLUG}`);
    await openManualSubscribe(page);
  });

  test("회차를 먼저 고르게 하고, '전체 회차' 선택지는 없다", async ({ page }) => {
    const rounds = page.getByRole("radiogroup", { name: "회차" });
    const roundNames = await rounds.getByRole("radio").allTextContents();
    expect(roundNames.slice(0, 3)).toEqual(["제1회", "제2회", "제3회"].map((round) => expect.stringMatching(roundOf2026(round))));
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(page.getByRole("radiogroup", { name: "시험" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "캘린더 구독" })).toBeDisabled();
    await expect(page.getByRole("link", { name: "캘린더 구독" })).toHaveCount(0);
  });

  test("회차와 시험(필기·실기)을 고르면 그것만 담긴 구독 피드", async ({ page, request }) => {
    await pickScope(page, "제2회", "실기");
    const path = ROUND_FEED("2026-2", "실기");
    await expect(page.getByRole("link", { name: "캘린더 구독" })).toHaveAttribute("href", new RegExp(`^webcal://.+${path}$`));
    const download = page.getByRole("link", { name: ".ics 파일 받기" });
    await expect(download).toHaveAttribute("href", path);
    await expect(download).toHaveAttribute("download", "전기기사-2026년 제2회-실기-시험일정.ics");

    const response = await request.get(path);
    expect(response.headers()["content-type"]).toContain("text/calendar");
    const ics = await response.text();
    expect(ics.match(/X-EXAMMOA-ROUND:[^\r\n]*/g)?.every((line) => line.endsWith("2026-2"))).toBe(true);
    expect(ics).toContain("X-EXAMMOA-STAGE:실기");
    expect(ics).not.toContain("X-EXAMMOA-STAGE:필기");
  });

  test("'회차 전체'를 고르면 그 회차의 접수·필기·실기를 파일로 받는다", async ({ page }) => {
    await pickScope(page, "제1회", "회차 전체");
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("link", { name: ".ics 파일 받기" }).click();
    const download = await downloadEvent;

    expect(download.suggestedFilename()).toBe("전기기사-2026년 제1회-시험일정.ics");
    const ics = await textOf(download);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(12); // 기간 일정 5개는 시작·마지막 날 2건씩 + 발표 2건
    expect(ics).toContain("X-EXAMMOA-STAGE:필기");
    expect(ics).toContain("X-EXAMMOA-STAGE:실기");
  });

  test("기존 구독 주소(전체·단계별)는 계속 응답한다", async ({ request }) => {
    for (const path of [`/api/ics/${SLUG}`, `/api/ics-stage/${SLUG}/${encodeURIComponent("필기")}`]) {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("text/calendar");
    }
  });
});

// 빌드 날 이후 일정만 보여 주므로 날짜를 하드코딩하지 않고 스냅샷에서 남은 일정이 있는 종목을 고른다
test("구글 캘린더 하나씩 추가: 링크가 일정 템플릿을 연다", async ({ page }) => {
  const exam = examWithUpcomingSchedule();
  test.skip(!exam, "빌드 날 이후 일정이 있는 종목이 없음");
  await page.goto(`/exam/${encodeURIComponent(exam!.slug)}`);
  await page.getByText("구글 캘린더에 하나씩 추가").click();
  // 일정이 담긴 주소는 누르는 순간 채운다(페이지 무게). 새 창을 열지 않게 우클릭 메뉴 신호로 채운다
  const link = page.getByRole("link", { name: "+ 추가" }).first();
  await link.dispatchEvent("contextmenu");
  const href = await link.getAttribute("href");
  const url = new URL(href!);
  expect(url.hostname).toBe("calendar.google.com");
  expect(url.searchParams.get("action")).toBe("TEMPLATE");
  expect(url.searchParams.get("text")).toContain(`[${exam!.name}]`);
});

test("고를 회차가 없으면 공고되면 들어오는 종목 전체 구독을 안내한다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2030-01-01T12:00:00+09:00"));
  await page.goto(`/exam/${SLUG}`);
  await openManualSubscribe(page);
  await expect(page.getByText("지금 고를 수 있는 회차가 없어요")).toBeVisible();
  await expect(page.getByRole("link", { name: "캘린더 구독" })).toHaveAttribute("href", new RegExp(`^webcal://.+/api/ics/${SLUG}$`));
});
