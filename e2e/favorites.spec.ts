import { expect, test } from "@playwright/test";

test.describe("즐겨찾기 (내 종목)", () => {
  test("상세에서 즐겨찾기하면 메인 '내 종목'에 다음 일정과 D-day가 나온다", async ({ page }) => {
    // 전기기사 2026 제1회 실기 원서접수 03.23 시작
    await page.clock.setFixedTime(new Date("2026-03-17T10:00:00+09:00"));
    await page.goto("/");
    const myExams = page.getByRole("main").getByRole("region", { name: /^내 종목/ });
    await expect(myExams).toContainText("즐겨찾기");

    await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
    const button = page.getByRole("button", { name: "즐겨찾기" });
    await button.click();
    await expect(page.getByRole("button", { name: "내 종목" })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/");
    await expect(myExams.getByRole("link", { name: "전기기사" })).toBeVisible();
    await expect(myExams).toContainText("실기 원서접수 시작");
    await expect(myExams).toContainText("D-6");

    const download = page.waitForEvent("download");
    await myExams.getByRole("button", { name: "내 종목 캘린더 받기" }).click();
    expect((await download).suggestedFilename()).toBe("내-종목-시험일정.ics");

    await myExams.getByRole("button", { name: "전기기사 즐겨찾기 해제" }).click();
    await expect(myExams.getByRole("link", { name: "전기기사" })).toHaveCount(0);
  });

  test("비어 있으면 인기 종목을 한 번에 담을 수 있다", async ({ page }) => {
    await page.goto("/");
    const myExams = page.getByRole("main").getByRole("region", { name: /^내 종목/ });
    await myExams.getByRole("button", { name: "정보처리기사 즐겨찾기" }).click();
    await expect(myExams.getByRole("link", { name: "정보처리기사" })).toBeVisible();
    await expect(myExams.getByText("많이 보는 종목 바로 담기")).toHaveCount(0);
  });

  test("저장된 값이 손상돼도 화면은 정상", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("cert-exam-schedule:favorites:v1", "{broken"));
    await page.goto("/");
    await expect(page.getByRole("main").getByRole("region", { name: /^내 종목/ })).toBeVisible();
  });
});

test("휴대폰 알림 받는 시험은 내 종목에서 보고 끌 수 있다", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("cert-exam-schedule:alerts:v1", JSON.stringify([{ slug: "전기기사", name: "전기기사", roundKey: "2026-2" }]));
  });
  await page.goto("/");
  const list = page.getByRole("region", { name: /휴대폰 알림 받는 시험/ });
  await expect(list.getByRole("link", { name: /전기기사 · 2026년 제2회/ })).toBeVisible();

  await list.getByRole("button", { name: "끄기" }).click();
  await expect(list).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: /휴대폰 알림 받는 시험/ })).toHaveCount(0);
});

test("연간 응시 계획표: 내 종목의 한 해 일정을 한 장으로, 인쇄할 땐 메뉴를 숨긴다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-01T10:00:00+09:00"));
  await page.goto(`/exam/${encodeURIComponent("전기기사")}`);
  await page.getByRole("button", { name: "즐겨찾기" }).click();

  await page.goto("/");
  await page.getByRole("link", { name: "계획표 인쇄·PDF" }).click();
  await expect(page).toHaveURL(/\/my\/plan$/);
  const sheet = page.getByRole("article");
  await expect(sheet.getByRole("heading", { name: "2026년 내 응시 계획표" })).toBeVisible();
  const electrical = sheet.getByRole("region", { name: "전기기사" }).or(sheet.locator("section", { hasText: "전기기사" }));
  await expect(electrical.getByRole("row", { name: /제1회 필기/ })).toContainText("1.12");
  await expect(page.getByRole("button", { name: "인쇄 · PDF 저장" })).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "인쇄 · PDF 저장" })).toBeHidden();
  await expect(page.getByRole("navigation", { name: "주 메뉴" }).first()).toBeHidden();
  await expect(sheet).toBeVisible();
});

test("계획표 페이지는 검색 결과에 내보내지 않는다", async ({ page }) => {
  await page.goto("/my/plan");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
