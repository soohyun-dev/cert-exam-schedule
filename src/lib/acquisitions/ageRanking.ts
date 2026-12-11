import type { Qualification } from "../data/types";
import { AGE_GROUPS, type AcquisitionCounts, type AgeGroup } from "./acquisitions";

/** 연령대 순위 페이지에 보여 줄 종목 수 */
export const AGE_RANKING_SIZE = 30;
/** 연령대 비중을 말할 만한 최소 취득자 수 (몇 명뿐인 종목의 100%가 위로 오지 않게) */
export const MIN_ACQUIRED_FOR_SHARE = 100;

export interface AgeRankingEntry {
  name: string;
  slug: string;
  grade: Qualification["grade"];
  /** 그 연령대 취득자 수 */
  count: number;
  /** 그 종목 취득자 중 이 연령대 비중 (0~1) */
  share: number;
}

/** 주격 조사: "20대가", "60대 이상이" */
export const withSubjectParticle = (group: AgeGroup) => `${group}${group.endsWith("이상") ? "이" : "가"}`;

/** 주소에는 띄어쓰기 없이 ("60대 이상" → "60대이상") */
export const ageSlugOf = (group: AgeGroup) => group.replace(/\s/g, "");
export const agePagePath = (group: AgeGroup) => `/ranking/age/${encodeURIComponent(ageSlugOf(group))}`;
export const findAgeGroup = (slug: string): AgeGroup | null => AGE_GROUPS.find((group) => ageSlugOf(group) === slug) ?? null;

/** 그 연령대 취득자가 많은 종목 순 */
export function ageRanking(items: Record<string, AcquisitionCounts>, qualifications: Qualification[], group: AgeGroup, size = AGE_RANKING_SIZE): AgeRankingEntry[] {
  return qualifications
    .flatMap((qualification) => {
      const counts = items[qualification.jmCd];
      const count = counts?.ages[group] ?? 0;
      if (!counts || count === 0) return [];
      return [{ name: qualification.name, slug: qualification.slug, grade: qualification.grade, count, share: count / counts.total }];
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, size);
}

/** 종목 페이지 한 줄: 가장 많은 연령대와 그 비중 (취득자가 적으면 null) */
export function acquisitionSummary(counts: AcquisitionCounts | undefined): { topAge: AgeGroup; topShare: number } | null {
  if (!counts || counts.total < MIN_ACQUIRED_FOR_SHARE) return null;
  const [top] = (Object.entries(counts.ages) as [AgeGroup, number][]).sort((a, b) => b[1] - a[1]);
  return top ? { topAge: top[0], topShare: top[1] / counts.total } : null;
}
