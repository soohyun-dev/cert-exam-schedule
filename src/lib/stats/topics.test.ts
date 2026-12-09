import { describe, expect, it } from "vitest";
import type { Grade } from "../data/types";
import { MIN_EXAMINEES_FOR_PASS_RATE, type RankingEntry } from "./ranking";
import { difficultyRankOf, findTopic, RANKING_TOPICS, TOPIC_GRADE_TOP_COUNT, TOPIC_TOP_COUNT, topicSections } from "./topics";

function entry(jmCd: string, grade: Grade, examinees: number, practicalPassRate: number | null): RankingEntry {
  return { jmCd, name: jmCd, slug: jmCd, grade, examinees, basis: "필기", previousExaminees: null, writtenPassRate: null, practicalPassRate };
}

const GRADES: Grade[] = ["기사", "기능사", "기술사"];
const entries = Array.from({ length: 40 }, (_, i) => entry(`q${i}`, GRADES[i % 3], 1000 + i * 10, (i + 1) / 50));
const tiny = entry("tiny", "기사", MIN_EXAMINEES_FOR_PASS_RATE - 1, 0.01);

describe("topicSections", () => {
  const hardest = findTopic("hardest")!;

  it("전체 TOP 20은 합격률 낮은 순, 응시자가 너무 적은 종목은 뺀다", () => {
    const { overall } = topicSections([...entries, tiny], hardest);
    expect(overall).toHaveLength(TOPIC_TOP_COUNT);
    expect(overall[0].jmCd).toBe("q0");
    expect(overall.map((e) => e.jmCd)).not.toContain("tiny");
  });

  it("등급별 TOP 5, 종목이 없는 등급(기능장·산업기사)은 뺀다", () => {
    const { byGrade } = topicSections(entries, hardest);
    expect(byGrade.map((s) => s.grade)).toEqual(["기술사", "기사", "기능사"]);
    expect(byGrade.every((s) => s.entries.length === TOPIC_GRADE_TOP_COUNT)).toBe(true);
    expect(byGrade[1].entries.every((e) => e.grade === "기사")).toBe(true);
  });

  it("응시자 많은 순은 합격률 없는 종목도 넣는다", () => {
    const noRate = entry("big", "기사", 999_999, null);
    // buildRanking이 이미 응시자 많은 순으로 정렬해 넘긴다
    expect(topicSections([noRate, ...entries], findTopic("popular")!).overall[0].jmCd).toBe("big");
  });

  it("주제 slug는 고유", () => {
    expect(new Set(RANKING_TOPICS.map((t) => t.slug)).size).toBe(RANKING_TOPICS.length);
    expect(findTopic("nope")).toBeNull();
  });
});

describe("difficultyRankOf", () => {
  it("합격률 낮은 순 전체·등급 내 순위", () => {
    expect(difficultyRankOf(entries, "q1")).toEqual({ overall: 2, total: 40, inGrade: 1, gradeTotal: 13 });
  });

  it("합격률 순위 대상이 아니면 null", () => {
    expect(difficultyRankOf([...entries, tiny], "tiny")).toBeNull();
  });
});
