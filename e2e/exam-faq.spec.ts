import { expect, test } from "@playwright/test";

test("종목 페이지: 자주 묻는 질문을 펼치면 일정 답이 보이고, 같은 내용이 FAQPage 구조화 데이터에 있다", async ({ page }) => {
  await page.goto(`/exam/${encodeURIComponent("세무사")}`);
  const faq = page.locator("section[aria-labelledby=faq-heading]");
  await expect(faq.getByRole("heading", { name: "세무사 자주 묻는 질문" })).toBeVisible();

  const registration = faq.locator("details", { hasText: "1차 원서접수 기간은 언제인가요?" });
  await registration.locator("summary").click();
  await expect(registration.getByText(/1차 원서접수: \d+\.\d+/)).toBeVisible();

  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  const faqPage = jsonLd.flatMap((text) => [JSON.parse(text)].flat()).find((data) => data["@type"] === "FAQPage");
  expect(faqPage.mainEntity.map((q: { name: string }) => q.name)).toContain("세무사 원서접수는 어디서 하나요?");
});
