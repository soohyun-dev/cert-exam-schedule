import type { PassRateBand } from "../stats/passRateBand";
import type { Grade } from "../data/types";
import { indexOfKorean, normalizeForSearch } from "./hangul";

export interface SearchItem {
  name: string;
  slug: string;
  grade: Grade;
  /** 줄임말 등 추가 검색어 */
  aliases?: string[];
  /** 인기 순위 (작을수록 위). 없으면 맨 뒤 */
  popularity?: number;
  /** 작년 최종 합격률 구간. 합격률 순위 대상이 아니면 없음 */
  passRateBand?: PassRateBand;
}

interface ScoredItem {
  item: SearchItem;
  score: number;
}

/** 점수: 낮을수록 위. 앞쪽에서 맞을수록, 이름이 짧을수록, 인기 종목일수록 위 */
function scoreOf(item: SearchItem, query: string): number | null {
  const candidates = [item.name, ...(item.aliases ?? [])].map(normalizeForSearch);
  const positions = candidates.map((text) => indexOfKorean(text, query)).filter((index) => index >= 0);
  if (positions.length === 0) return null;

  const MATCH_POSITION_WEIGHT = 1000;
  const NAME_LENGTH_WEIGHT = 10;
  const UNRANKED_POPULARITY = 100;
  return (
    Math.min(...positions) * MATCH_POSITION_WEIGHT +
    item.name.length * NAME_LENGTH_WEIGHT +
    Math.min(item.popularity ?? UNRANKED_POPULARITY, UNRANKED_POPULARITY)
  );
}

/** 종목 검색 (완성형·초성·줄임말) */
export function searchQualifications(items: SearchItem[], rawQuery: string, limit = 8): SearchItem[] {
  const query = normalizeForSearch(rawQuery);
  if (!query) return [];
  return items
    .map((item): ScoredItem | null => {
      const score = scoreOf(item, query);
      return score === null ? null : { item, score };
    })
    .filter((scored): scored is ScoredItem => scored !== null)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((scored) => scored.item);
}
