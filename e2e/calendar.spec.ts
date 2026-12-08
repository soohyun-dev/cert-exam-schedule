import { expect, test } from "@playwright/test";

const SLUG = encodeURIComponent("전기기사");

test.describe("캘린더에 추가 – 전기기사", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-03-01T12:00:00+09:00"));
    await page.goto(`/exam/${SLUG}`);
  });

  test("구독 링크는 webcal://, 다운로드 링크는 .ics 피드", async ({ page }) => {
    const subscribe = page.getByRole("link", { name: "캘린더 구독" });
    await expect(subscribe).toHaveAttribute("href", new RegExp(`^webcal://.+/api/ics/${SLUG}$`));

    const download = page.getByRole("link", { name: ".ics 파일 받기" });
    await expect(download).toHaveAttribute("href", `/api/ics/${SLUG}`);
    await expect(download).toHaveAttribute("download", "전기기사-시험일정.ics");
  });

  test("다운로드하면 iCal 파일을 받는다", async ({ page }) => {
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
});
