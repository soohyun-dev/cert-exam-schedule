import { describe, expect, it } from "vitest";
import { badgeEmbedHtml, badgeTextOf, estimateTextWidth, renderBadgeSvg } from "./badge";

const headline = { label: "필기 원서접수 시작", dday: "D-3", roundTitle: "2027년 제1회" };

describe("D-day 배지", () => {
  it("종목·다음 일정·D-day 한 줄, 일정이 없으면 공고 전", () => {
    expect(badgeTextOf({ qualificationName: "전기기사", headline })).toBe("전기기사 필기 원서접수 시작 D-3");
    expect(badgeTextOf({ qualificationName: "전기기사", headline: null })).toBe("전기기사 다음 일정 공고 전");
  });

  it("한글은 영문보다 넓게 어림한다", () => {
    expect(estimateTextWidth("가나")).toBeGreaterThan(estimateTextWidth("AB"));
  });

  it("SVG에 글을 넣되 특수문자는 이스케이프", () => {
    const svg = renderBadgeSvg({ qualificationName: "A&B<기사>", headline });
    expect(svg).toContain("A&amp;B&lt;기사&gt; 필기 원서접수 시작 D-3");
    expect(svg).not.toContain("A&B<");
    expect(svg.startsWith("<svg")).toBe(true);
  });

  it("붙여 넣을 HTML은 종목 페이지로 연결하고 유입 출처를 남긴다", () => {
    const html = badgeEmbedHtml("전기기사", "전기기사");
    expect(html).toContain("/exam/%EC%A0%84%EA%B8%B0%EA%B8%B0%EC%82%AC?ref=badge");
    expect(html).toContain("/badge/%EC%A0%84%EA%B8%B0%EA%B8%B0%EC%82%AC.svg");
  });
});
