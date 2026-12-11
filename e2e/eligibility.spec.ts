import { expect, test } from "@playwright/test";

test("응시자격 자가진단: 종목 페이지에서 들어가 4년제 졸업예정이면 기사 4호(관련학과 확인)", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("정보처리기사")}`);
  await page.getByRole("link", { name: /기사 응시자격 자가진단/ }).click();
  const targetGroup = page.getByRole("group", { name: "어떤 등급에 응시하려고 하나요?" });
  await expect(targetGroup.getByRole("button", { name: "기사", exact: true })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("group", { name: "가진 국가기술자격 중 가장 높은 등급은요?" }).getByRole("button", { name: "없음" }).click();
  await page.getByRole("button", { name: "4년제 최종학년" }).click();
  const result = page.getByRole("region", { name: "자가진단 결과" });
  await expect(result).toContainText("이 조건에 해당하면 응시할 수 있어요");
  await expect(result).toContainText("기사 4호");
  await expect(result).toContainText("전공이 그 종목의 관련학과인지");
});

test("응시자격 자가진단: 해당 조항이 없으면 가장 가까운 길, 경력을 늘리면 바로 바뀐다", async ({ page }) => {
  await page.goto("/tools/eligibility");
  await page.getByRole("button", { name: "산업기사", exact: true }).click();
  await page.getByRole("group", { name: "가진 국가기술자격 중 가장 높은 등급은요?" }).getByRole("button", { name: "없음" }).click();
  await page.getByRole("button", { name: "고졸 이하" }).click();
  const result = page.getByRole("region", { name: "자가진단 결과" });
  await expect(result).toContainText("해당하는 조항이 없어요");
  await expect(result).toContainText("관련 경력 2년 더");

  await page.getByRole("button", { name: "경력 1년 늘리기" }).click();
  await page.getByRole("button", { name: "경력 1년 늘리기" }).click();
  await expect(result).toContainText("산업기사 6호");
});

test("기능사는 제한 없음", async ({ page }) => {
  await page.goto("/tools/eligibility");
  await page.getByRole("button", { name: "기능사", exact: true }).click();
  await expect(page.getByRole("region", { name: "자가진단 결과" })).toContainText("응시자격 제한이 없어요");
});
