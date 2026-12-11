import { expect, test } from "@playwright/test";

test("내 자격증 기록: 딴 자격증을 추가하면 목록과 다음 단계가 나오고, 새로고침해도 남는다", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-11T10:00:00+09:00"));
  await page.goto("/my/certificates");
  await page.getByRole("combobox", { name: "딴 자격증 추가" }).fill("전기기능사");
  await page.getByRole("option", { name: /전기기능사/ }).first().click();
  await page.getByRole("combobox", { name: "취득 연도" }).selectOption("2024");

  const list = page.getByRole("region", { name: /내 자격증/ });
  await expect(list.getByRole("link", { name: "전기기능사" })).toBeVisible();
  await expect(list).toContainText("2024년 취득");
  const nextSteps = page.getByRole("region", { name: "다음 단계" });
  await expect(nextSteps.getByRole("link").first()).toContainText("산업기사");

  await page.reload();
  await expect(page.getByRole("link", { name: "전기기능사" })).toBeVisible();
  await page.getByRole("button", { name: "전기기능사 기록 지우기" }).click();
  await expect(page.getByText("아직 기록한 자격증이 없어요")).toBeVisible();
});

test("내 자격증 카드: 브라우저에서 이미지를 그려 저장할 수 있다", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cert-exam-schedule:certificates:v1", JSON.stringify([{ slug: "전기기사", name: "전기기사", grade: "기사", year: 2025 }]));
  });
  await page.goto("/my/certificates");
  await page.getByRole("button", { name: "카드로 공유" }).click();
  const dialog = page.getByRole("dialog", { name: "나의 자격증 카드" });
  await expect(dialog.getByRole("img", { name: "나의 자격증 1개 카드" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "이미지 저장" })).toHaveAttribute("download", "나의_자격증_1개.png");
});
