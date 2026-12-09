import { TECHNICAL_GRADES, type Grade } from "../data/types";
import { sortRanking, type RankingEntry, type RankingOrder } from "./ranking";

/** 검색으로 들어오는 순위 주제 페이지 (/ranking/[topic]) */
export type RankingTopicSlug = "hardest" | "easiest" | "popular";

export interface RankingTopic {
  slug: RankingTopicSlug;
  order: RankingOrder;
  /** 페이지 제목 앞부분. 예: "합격률 낮은 자격증 순위" */
  title: string;
  /** 짧은 이름 (다른 주제로 가는 링크) */
  shortTitle: string;
  /** 검색 제목에 붙이는 말 */
  searchPhrase: string;
  /** 표에서 강조하는 값 */
  metric: "passRate" | "examinees";
  description: string;
}

export const RANKING_TOPICS: RankingTopic[] = [
  {
    slug: "hardest",
    order: "passRateLow",
    title: "합격률 낮은 자격증 순위",
    shortTitle: "어려운 자격증",
    searchPhrase: "어려운 국가기술자격",
    metric: "passRate",
    description: "최종(실기) 합격률이 낮은 순서입니다. 합격률이 낮을수록 어려운 시험으로 보았습니다.",
  },
  {
    slug: "easiest",
    order: "passRateHigh",
    title: "합격률 높은 자격증 순위",
    shortTitle: "합격률 높은 자격증",
    searchPhrase: "따기 쉬운 국가기술자격",
    metric: "passRate",
    description: "최종(실기) 합격률이 높은 순서입니다.",
  },
  {
    slug: "popular",
    order: "examinees",
    title: "응시자 많은 자격증 순위",
    shortTitle: "인기 자격증",
    searchPhrase: "인기 국가기술자격",
    metric: "examinees",
    description: "응시자가 많은 순서입니다. 필기 응시자 기준이며, 필기가 없는 종목은 실기 응시자로 셉니다.",
  },
];

/** 전체 순위에 보여 줄 수 */
export const TOPIC_TOP_COUNT = 20;
/** 등급별 순위에 보여 줄 수 */
export const TOPIC_GRADE_TOP_COUNT = 5;

export function findTopic(slug: string): RankingTopic | null {
  return RANKING_TOPICS.find((topic) => topic.slug === slug) ?? null;
}

export interface TopicSections {
  overall: RankingEntry[];
  byGrade: { grade: Grade; entries: RankingEntry[] }[];
}

/** 주제 페이지 내용: 전체 TOP 20 + 등급별 TOP 5 (해당 종목이 없는 등급은 뺌) */
export function topicSections(entries: RankingEntry[], topic: RankingTopic): TopicSections {
  return {
    overall: sortRanking(entries, topic.order).slice(0, TOPIC_TOP_COUNT),
    byGrade: TECHNICAL_GRADES.map((grade) => ({
      grade,
      entries: sortRanking(entries, topic.order, grade).slice(0, TOPIC_GRADE_TOP_COUNT),
    })).filter((section) => section.entries.length > 0),
  };
}

/** 합격률 낮은 순에서 몇 위인지 (전체·같은 등급). 합격률 순위 대상이 아니면 null */
export function difficultyRankOf(entries: RankingEntry[], jmCd: string): { overall: number; total: number; inGrade: number; gradeTotal: number } | null {
  const hardest = sortRanking(entries, "passRateLow");
  const index = hardest.findIndex((e) => e.jmCd === jmCd);
  if (index === -1) return null;
  const sameGrade = hardest.filter((e) => e.grade === hardest[index].grade);
  return { overall: index + 1, total: hardest.length, inGrade: sameGrade.findIndex((e) => e.jmCd === jmCd) + 1, gradeTotal: sameGrade.length };
}
