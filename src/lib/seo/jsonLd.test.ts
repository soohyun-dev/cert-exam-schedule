import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { Qualification } from "../data/types";
import { breadcrumbJsonLd, examEventsJsonLd, faqPageJsonLd, serializeJsonLd, websiteJsonLd } from "./jsonLd";

const ELECTRICAL: Qualification = { jmCd: "1150", name: "전기기사", slug: "전기기사", grade: "기사", field: "", subField: "" };
const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const PAGE = "https://example.com/exam/전기기사";

describe("examEventsJsonLd", () => {
  const events = examEventsJsonLd(ELECTRICAL, rounds, PAGE);

  it("회차마다 필기·실기 시험 2건 (3회 → 6건)", () => {
    expect(events).toHaveLength(6);
  });

  it("Event 필수 속성: 이름·시작·종료·장소", () => {
    expect(events[0]).toMatchObject({
      "@type": "Event",
      name: "전기기사 2026년 제1회 필기시험",
      startDate: "2026-01-30",
      endDate: "2026-03-03",
      location: { "@type": "Place", address: { addressCountry: "KR" } },
      url: PAGE,
    });
  });

  it("이미지: 종목 페이지의 공유 이미지", () => {
    expect(events[0].image).toEqual([`${PAGE}/opengraph-image`]);
  });

  it("기준일을 주면 그 전에 끝난 시험은 뺀다 (끝나는 날 당일은 남김)", () => {
    expect(examEventsJsonLd(ELECTRICAL, rounds, PAGE, "2026-03-03")[0]).toMatchObject({ name: "전기기사 2026년 제1회 필기시험" });
    const afterFirstExam = examEventsJsonLd(ELECTRICAL, rounds, PAGE, "2026-03-04");
    expect(afterFirstExam).toHaveLength(5);
    expect(afterFirstExam[0]).not.toMatchObject({ name: "전기기사 2026년 제1회 필기시험" });
  });
});

describe("breadcrumbJsonLd", () => {
  it("순서대로 position", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "홈", url: "https://example.com" },
      { name: "전기기사", url: PAGE },
    ]);
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "홈", item: "https://example.com" },
      { "@type": "ListItem", position: 2, name: "전기기사", item: PAGE },
    ]);
  });
});

describe("serializeJsonLd", () => {
  it("</script> 탈출을 막는다", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("websiteJsonLd", () => {
  it("사이트 이름과 다른 이름, 메인 주소", () => {
    expect(websiteJsonLd({ name: "시험모아", alternateName: "자격증 시험일정", url: "https://example.com" })).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "시험모아",
      alternateName: "자격증 시험일정",
      url: "https://example.com/",
    });
  });
});

describe("faqPageJsonLd", () => {
  it("질문과 줄 단위 답을 FAQPage로 묶는다", () => {
    expect(faqPageJsonLd([{ question: "언제?", answerLines: ["1줄", "2줄"] }])).toEqual({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [{ "@type": "Question", name: "언제?", acceptedAnswer: { "@type": "Answer", text: "1줄\n2줄" } }],
    });
  });
});
