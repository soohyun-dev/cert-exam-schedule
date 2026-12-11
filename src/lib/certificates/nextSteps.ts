import { CLAUSES, HELD_GRADE_RANK, type HeldGrade, type TargetGrade } from "../eligibility/rules";
import type { Certificate } from "./certificates";

export interface NextStep {
  target: TargetGrade;
  clauseNo: number;
  /** 같은(유사) 분야 실무 경력(년). 없으면 바로 */
  years: number;
  text: string;
}

const HELD_GRADES = Object.keys(HELD_GRADE_RANK) as HeldGrade[];
const isHeldGrade = (grade: string): grade is HeldGrade => HELD_GRADES.includes(grade as HeldGrade);

/** 가진 국가기술자격 중 가장 높은 등급 */
export function highestHeld(certificates: Certificate[]): HeldGrade | null {
  return certificates
    .map((certificate) => certificate.grade)
    .filter(isHeldGrade)
    .reduce<HeldGrade | null>((best, grade) => (!best || HELD_GRADE_RANK[grade] > HELD_GRADE_RANK[best] ? grade : best), null);
}

/**
 * 가진 등급으로 열리는 윗 등급 응시자격 (응시자격 규칙 표에서 그 등급을 직접 이름으로 드는 조항만).
 * 훈련과정 등 다른 조건이 함께 필요한 조항과 같은 등급 다른 종목 조항은 뺀다. 경력이 짧은 순.
 */
export function nextStepsOf(held: HeldGrade): NextStep[] {
  const targets = Object.keys(CLAUSES) as TargetGrade[];
  return targets
    .filter((target) => HELD_GRADE_RANK[target] > HELD_GRADE_RANK[held])
    .flatMap((target) =>
      CLAUSES[target]
        .filter((clause) => clause.cert?.grade === held && !clause.extra && !clause.education)
        .map((clause) => ({ target, clauseNo: clause.no, years: clause.years ?? 0, text: clause.text })),
    )
    .sort((a, b) => a.years - b.years || HELD_GRADE_RANK[a.target] - HELD_GRADE_RANK[b.target]);
}
