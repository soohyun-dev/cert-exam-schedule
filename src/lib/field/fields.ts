import { PROFESSIONAL_GRADE, type Grade, type Qualification } from "../data/types";

/*
 * 분야별 자격증 지도 (/field/[분야]): 국가기술자격의 대직무분야마다 등급 사다리로 종목을 모은다.
 * 국가전문자격은 분야 이름이 곧 종목명(예: 행정사)이라 지도가 되지 않아 뺀다(3차 기획안).
 */

/** 종목이 이보다 적은 분야는 내용이 얇아 페이지를 만들지 않는다(검색엔진이 얇은 페이지로 봄) */
export const MIN_FIELD_QUALIFICATIONS = 5;

/** 입문 등급부터: 기능사 → 산업기사 → 기사 → 기능장·기술사 */
export const LADDER_GRADES: Grade[] = ["기능사", "산업기사", "기사", "기능장", "기술사"];

export interface FieldSummary {
  /** 데이터의 대직무분야명. 예: "전기.전자" */
  name: string;
  /** 화면 이름. 예: "전기·전자" */
  label: string;
  slug: string;
  count: number;
}

/** "전기.전자" → "전기·전자" (데이터는 마침표로 이어 씀) */
export const fieldLabelOf = (name: string) => name.replaceAll(".", "·");
/** "전기.전자" → "전기-전자" (종목 slug와 같은 규칙: 가운뎃점·마침표는 하이픈) */
export const fieldSlugOf = (name: string) => name.replaceAll(".", "-");
export const fieldPagePath = (slug: string) => `/field/${encodeURIComponent(slug)}`;

/** 페이지를 만드는 분야들, 종목 많은 순 */
export function fieldsOf(qualifications: Qualification[]): FieldSummary[] {
  const counts = new Map<string, number>();
  for (const qualification of qualifications) {
    if (qualification.grade === PROFESSIONAL_GRADE || !qualification.field) continue;
    counts.set(qualification.field, (counts.get(qualification.field) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count >= MIN_FIELD_QUALIFICATIONS)
    .map(([name, count]) => ({ name, label: fieldLabelOf(name), slug: fieldSlugOf(name), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export interface LadderStep<T> {
  grade: Grade;
  items: T[];
}

/** 분야 종목을 등급 사다리로. 등급 안에서는 정렬 기준(응시자 많은 순 등)을 받는다 */
export function ladderOf<T extends { grade: Grade }>(items: T[], compare: (a: T, b: T) => number): LadderStep<T>[] {
  return LADDER_GRADES.map((grade) => ({ grade, items: items.filter((item) => item.grade === grade).sort(compare) })).filter((step) => step.items.length > 0);
}

export interface FieldEntry {
  name: string;
  slug: string;
  grade: Grade;
  subField: string;
  /** 응시자 순위와 같은 기준(필기, 없으면 실기)의 작년 응시자. 통계 없으면 null */
  examinees: number | null;
  /** 다음 정기 원서접수 기간 문구, 상시 시험이면 "상시", 없으면 null */
  nextRegistration: string | null;
}

/** 응시자 많은 순, 통계 없는 종목은 뒤로 이름순 */
export const byExaminees = (a: FieldEntry, b: FieldEntry) => (b.examinees ?? -1) - (a.examinees ?? -1) || a.name.localeCompare(b.name);
