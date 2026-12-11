import { describe, expect, it } from "vitest";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { readFixture } from "@/test/fixtures";
import { renderWidgetHtml, widgetEmbedCode, widgetEstimate, widgetRounds, WIDGET_ROUND_LIMIT } from "./widget";

const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("widgetRounds", () => {
  it("오늘 기준 끝나지 않은 회차만, 단계별 정기 접수·시험·발표", () => {
    // 전기기사 2026: 2회 최종 발표 9월, 3회는 12.11 최종 발표
    const shown = widgetRounds(rounds, "2026-10-01");
    expect(shown.map((round) => round.title)).toEqual(["2026년 제3회"]);
    expect(shown[0].stages.map((stage) => stage.label)).toEqual(["필기", "실기"]);
    expect(shown[0].stages[1].pass).toBe("12.11(금)");
  });

  it("마지막 발표 당일까지 보이고 다음 날 사라진다", () => {
    expect(widgetRounds(rounds, "2026-12-11")).toHaveLength(1);
    expect(widgetRounds(rounds, "2026-12-12")).toHaveLength(0);
  });

  it(`최대 ${WIDGET_ROUND_LIMIT}개`, () => {
    expect(widgetRounds(rounds, "2026-01-01").length).toBeLessThanOrEqual(WIDGET_ROUND_LIMIT);
  });
});

describe("renderWidgetHtml", () => {
  it("스크립트 없는 HTML, 이름은 이스케이프, 남은 회차가 없으면 안내", () => {
    const html = renderWidgetHtml({ name: "<b>시험</b>", slug: "시험", rounds: [], today: "2026-12-12" });
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;b&gt;시험&lt;/b&gt;");
    expect(html).toContain("남은 회차가 없어요");
    expect(html).toContain('target="_blank"');
  });

  it("남은 회차가 없고 다음 해가 공고 전이면 작년 기준 예상 시기를 참고·예상 안내와 함께", () => {
    const estimate = widgetEstimate(rounds, 2027);
    expect(estimate?.rounds[0].title).toContain("2027");
    expect(estimate!.rounds.length).toBeLessThanOrEqual(WIDGET_ROUND_LIMIT);
    const html = renderWidgetHtml({ name: "정보처리기사", slug: "정보처리기사", rounds: [], estimate, today: "2026-12-12" });
    expect(html).toContain("2027년 일정은 아직 공고 전");
    expect(html).toContain("참고·예상");
    expect(html).toMatch(/\d+월 (초|중순|말)/);
    expect(html).not.toContain("남은 회차가 없어요");
  });

  it("직전 해 회차가 없으면 예상도 없다", () => {
    expect(widgetEstimate([], 2027)).toBeNull();
  });

  it("iframe 코드는 위젯 주소를 가리킨다", () => {
    expect(widgetEmbedCode("전기기사", "전기기사")).toMatch(/<iframe src="[^"]+\/embed\/%EC%A0%84%EA%B8%B0%EA%B8%B0%EC%82%AC" title="전기기사 시험일정"/);
  });
});

describe("위젯 크기", () => {
  it("다음 회차만: 같은 위젯 주소에 #next를 붙이고 높이를 줄임", () => {
    const code = widgetEmbedCode("전기기사", "전기기사", "next");
    expect(code).toMatch(/\/embed\/%EC%A0%84%EA%B8%B0%EA%B8%B0%EC%82%AC#next"/);
    expect(code).toContain('height="280"');
  });
});
