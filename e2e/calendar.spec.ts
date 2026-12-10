import { expect, test, type Page } from "@playwright/test";

const SLUG = encodeURIComponent("전기기사");

async function pickScope(page: Page, round: string, stage: string) {
  await page.getByRole("radiogroup", { name: "회차" }).getByRole("radio", { name: round, exact: true }).click();
  await page.getByRole("radiogroup", { name: "단계" }).getByRole("radio", { name: stage, exact: true }).click();
}

test.describe("캘린더에 추가 – 전기기사", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-03-01T12:00:00+09:00"));
    await page.goto(`/exam/${SLUG}`);
  });

  test("처음에는 받을 범위를 먼저 고르게 한다", async ({ page }) => {
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(page.getByRole("radiogroup", { name: "회차" })).toBeVisible();
    await expect(page.getByRole("button", { name: "캘린더 구독" })).toBeDisabled();
    await expect(page.getByRole("link", { name: "캘린더 구독" })).toHaveCount(0);
  });

  test("구독 링크는 webcal://, 다운로드 링크는 .ics 피드", async ({ page }) => {
    await pickScope(page, "전체", "전체");
    const subscribe = page.getByRole("link", { name: "캘린더 구독" });
    await expect(subscribe).toHaveAttribute("href", new RegExp(`^webcal://.+/api/ics/${SLUG}$`));

    const download = page.getByRole("link", { name: ".ics 파일 받기" });
    await expect(download).toHaveAttribute("href", `/api/ics/${SLUG}`);
    await expect(download).toHaveAttribute("download", "전기기사-시험일정.ics");
  });

  test("다운로드하면 iCal 파일을 받는다", async ({ page }) => {
    await pickScope(page, "전체", "전체");
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("link", { name: ".ics 파일 받기" }).click();
    const download = await downloadEvent;

    expect(download.suggestedFilename()).toBe("전기기사-시험일정.ics");
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    const ics = Buffer.concat(chunks).toString("utf8");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(21);
  });

  test("피드는 text/calendar로 응답한다", async ({ request }) => {
    const response = await request.get(`/api/ics/${SLUG}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/calendar");
  });

  test("구글 캘린더 하나씩 추가: 링크가 일정 템플릿을 연다", async ({ page }) => {
    await page.getByText("구글 캘린더에 하나씩 추가").click();
    const first = page.getByRole("link", { name: "+ 추가" }).first();
    const href = await first.getAttribute("href");
    const url = new URL(href!);
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toContain("[전기기사]");
  });

  test("단계만 '필기'로 고르면 구독·파일이 필기 피드", async ({ page, request }) => {
    await pickScope(page, "전체", "필기");
    const stagePath = `/api/ics-stage/${SLUG}/${encodeURIComponent("필기")}`;
    await expect(page.getByRole("link", { name: "캘린더 구독" })).toHaveAttribute("href", new RegExp(`^webcal://.+${stagePath}$`));
    await expect(page.getByRole("link", { name: ".ics 파일 받기" })).toHaveAttribute("href", stagePath);

    const response = await request.get(stagePath);
    expect(response.headers()["content-type"]).toContain("text/calendar");
    const ics = await response.text();
    expect(ics).toContain("X-EXAMMOA-STAGE:필기");
    expect(ics).not.toContain("X-EXAMMOA-STAGE:실기");
  });

  test("회차와 단계를 고르면 그 회차·단계만 담긴 구독 피드", async ({ page, request }) => {
    await pickScope(page, "제2회", "실기");
    const roundPath = `/api/ics-round/${SLUG}/2026-2/${encodeURIComponent("실기")}`;
    await expect(page.getByRole("link", { name: "캘린더 구독" })).toHaveAttribute("href", new RegExp(`^webcal://.+${roundPath}$`));
    const download = page.getByRole("link", { name: ".ics 파일 받기" });
    await expect(download).toHaveAttribute("href", roundPath);
    await expect(download).toHaveAttribute("download", "전기기사-2026년 제2회-실기-시험일정.ics");

    const ics = await (await request.get(roundPath)).text();
    expect(ics.match(/X-EXAMMOA-ROUND:[^\r\n]*/g)?.every((line) => line.endsWith("2026-2"))).toBe(true);
    expect(ics).toContain("X-EXAMMOA-STAGE:실기");
    expect(ics).not.toContain("X-EXAMMOA-STAGE:필기");
  });

  test("여러 회차를 골라 파일로 받기: 고른 회차·단계의 일정만 담긴 파일", async ({ page }) => {
    await page.getByText("여러 회차를 골라 파일로 받기").click();
    const roundChips = page.getByRole("group", { name: "회차" }).getByRole("button");
    const roundCount = await roundChips.count();
    for (let index = 1; index < roundCount; index++) await roundChips.nth(index).click();
    await page.getByRole("group", { name: "단계" }).getByRole("button", { name: /실기/ }).click();

    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "선택한 1개 회차 받기" }).click();
    const download = await downloadEvent;
    expect(download.suggestedFilename()).toBe("전기기사-선택-시험일정.ics");

    const chunks: Buffer[] = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
    const ics = Buffer.concat(chunks).toString("utf8").replace(/\r\n /g, "");
    const events = ics.split("BEGIN:VEVENT").slice(1);
    expect(events.length).toBeGreaterThan(0);
    const roundKeys = new Set(events.map((event) => event.match(/X-EXAMMOA-ROUND:(\S+)/)![1]));
    expect(roundKeys.size).toBe(1);
    for (const event of events) expect(event).toContain("X-EXAMMOA-STAGE:필기");
    expect(ics).toContain("X-WR-CALNAME:전기기사 선택 일정");
  });
});
