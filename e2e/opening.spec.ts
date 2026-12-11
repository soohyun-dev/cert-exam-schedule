import { expect, test } from "@playwright/test";
import { HOME_OPENING_DAYS } from "../src/lib/registration/opening";
import { addDays, toSeoulDate } from "../src/lib/schedule/date";
import { firstUpcomingOpening } from "./homeData";

test.describe("원서접수 오픈 준비", () => {
  test("열리기 3일 전엔 D-3, 국가기술자격은 첫날 10시 전엔 남은 시간, 10시부터 접수 중", async ({ page }) => {
    const opening = await firstUpcomingOpening();
    test.skip(!opening, "빌드 날 이후 열리는 정기 원서접수가 없음");
    const hero = page.getByRole("region", { name: opening!.title }).first();

    await page.clock.setFixedTime(new Date(`${addDays(opening!.start, -3)}T12:00:00+09:00`));
    await page.goto("/open");
    await expect(hero).toContainText("D-3");

    if (!opening!.isTechnical) return;
    await page.clock.setFixedTime(new Date(`${opening!.start}T09:30:00+09:00`));
    await page.reload();
    await expect(hero).toContainText("30분 남음");
    await page.clock.setFixedTime(new Date(`${opening!.start}T10:00:00+09:00`));
    await page.reload();
    await expect(hero).toContainText("접수 중");
  });

  test("접수 전에 챙길 것과 응시자격 자가진단 연결", async ({ page }) => {
    await page.goto("/open");
    const prepare = page.getByRole("region", { name: "접수 전에 챙길 것" });
    await expect(prepare.getByText("큐넷 로그인 확인")).toBeVisible();
    await prepare.getByRole("link", { name: /응시자격 자가진단/ }).click();
    await expect(page).toHaveURL(/\/tools\/eligibility$/);
  });

  test("홈: 7일 안에 열리는 접수가 있으면 맨 위 띠에서 접수 오픈 준비로", async ({ page }) => {
    const opening = await firstUpcomingOpening();
    test.skip(!opening || opening.start > addDays(toSeoulDate(new Date()), HOME_OPENING_DAYS), "홈에 보낸 기간 안에 열리는 정기 원서접수가 없음");
    const daysBefore = 3;
    await page.clock.setFixedTime(new Date(`${addDays(opening!.start, -daysBefore)}T12:00:00+09:00`));
    await page.goto("/");
    const strip = page.getByRole("link", { name: /준비하기/ });
    await expect(strip).toContainText(`D-${daysBefore}`);
    await strip.click();
    await expect(page).toHaveURL(/\/open$/);
  });
});

test("접수 취소 환불은 큐넷 환불안내로 연결", async ({ page }) => {
  await page.goto("/open");
  await expect(page.getByRole("link", { name: /큐넷 환불 기준 보기/ })).toHaveAttribute("href", /q-net\.or\.kr\/crf022\.do/);
});

test("접수 준비의 시험장 후보에서 지역별 시험장으로", async ({ page }) => {
  await page.goto("/open");
  await page.getByRole("link", { name: "지역별 시험장 보기" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "시험장 찾기" })).toBeVisible();
  await page.getByRole("link", { name: /^서울/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /서울 시험장 \d+곳/ })).toBeVisible();
  await expect(page.getByText("서울국가자격시험장").first()).toBeVisible();
});
