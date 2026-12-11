import { PROFESSIONAL_GRADE, type Grade, type Qualification } from "./types";

/*
 * 종목 페이지의 "다음 자격증": 같은 이름 줄기의 등급 사다리(전기기능사 → 전기산업기사 → 전기기사 …)와
 * 같은 직무분야에서 응시자가 많은 종목. 공단 종목 목록의 이름·등급·직무분야만으로 정한다(추측 없음).
 */

/** 낮은 등급 → 높은 등급. 기능장과 기술사는 둘 다 최상위라 기능장을 먼저 둔다 */
const LADDER_ORDER: Grade[] = ["기능사", "산업기사", "기사", "기능장", "기술사"];
export const RELATED_LIMIT = 6;

/** "전기산업기사"(산업기사) → "전기". 국가기술자격이고 이름이 등급으로 끝날 때만 */
export function stemOf({ name, grade }: Pick<Qualification, "name" | "grade">): string | null {
  if (grade === PROFESSIONAL_GRADE || !name.endsWith(grade)) return null;
  const stem = name.slice(0, -grade.length);
  return stem.length > 0 ? stem : null;
}

/** 같은 줄기의 등급들 (자기 포함, 낮은 등급부터). 다른 등급이 없으면 빈 배열 */
export function gradeLadderOf(target: Qualification, all: Qualification[]): Qualification[] {
  const stem = stemOf(target);
  if (!stem) return [];
  const ladder = all
    .filter((q) => stemOf(q) === stem)
    .sort((a, b) => LADDER_ORDER.indexOf(a.grade) - LADDER_ORDER.indexOf(b.grade));
  return ladder.length > 1 ? ladder : [];
}

/** 같은 직무분야(대·중분류)에서 응시자 많은 순. 사다리에 이미 나온 종목과 자기는 뺀다 */
export function sameFieldPopular(
  target: Qualification,
  all: Qualification[],
  examineesOf: (jmCd: string) => number,
  limit = RELATED_LIMIT,
): Qualification[] {
  const excluded = new Set([target.jmCd, ...gradeLadderOf(target, all).map((q) => q.jmCd)]);
  return all
    .filter((q) => !excluded.has(q.jmCd) && q.field === target.field && q.subField === target.subField)
    .sort((a, b) => examineesOf(b.jmCd) - examineesOf(a.jmCd) || a.name.localeCompare(b.name, "ko"))
    .slice(0, limit);
}
