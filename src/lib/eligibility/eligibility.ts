import { CLAUSES, HELD_GRADE_RANK, type Clause, type Education, type Extra, type HeldGrade, type TargetGrade } from "./rules";

export interface EligibilityAnswers {
  /** 가진 국가기술자격 중 가장 높은 등급 */
  held: HeldGrade | null;
  education: Education;
  /** 관련 분야 실무 경력(년) */
  years: number;
  extras: Extra[];
}

/** 조건이 맞지 않을 때 모자란 것 하나 */
export type Gap = { kind: "years"; short: number } | { kind: "cert"; grade: HeldGrade } | { kind: "education" } | { kind: "extra" };

export type EligibilityResult =
  /** 판단할 것 없이 맞는 조항이 있음 (기능사, 외국 자격 등) */
  | { kind: "eligible"; clauses: Clause[] }
  /** 직무분야·관련학과 확인을 전제로 맞는 조항 */
  | { kind: "conditional"; clauses: Clause[] }
  /** 맞는 조항이 없음: 하나만 채우면 되는 가장 가까운 길 */
  | { kind: "notYet"; nearest: { clause: Clause; gaps: Gap[] }[] };

const NEAREST_LIMIT = 2;

function certGap(clause: Clause, held: HeldGrade | null): Gap | null {
  if (!clause.cert) return null;
  const required = HELD_GRADE_RANK[clause.cert.grade];
  const rank = held ? HELD_GRADE_RANK[held] : 0;
  const isMet = clause.cert.match === "exact" ? rank === required : rank >= required;
  return isMet ? null : { kind: "cert", grade: clause.cert.grade };
}

/** 조항에서 모자란 것들 (비어 있으면 맞음) */
function gapsOf(clause: Clause, answers: EligibilityAnswers): Gap[] {
  const gaps: Gap[] = [];
  const cert = certGap(clause, answers.held);
  if (cert) gaps.push(cert);
  if (clause.education && !clause.education.includes(answers.education)) gaps.push({ kind: "education" });
  if (clause.extra && !clause.extra.some((extra) => answers.extras.includes(extra))) gaps.push({ kind: "extra" });
  if (clause.years && answers.years < clause.years) gaps.push({ kind: "years", short: clause.years - answers.years });
  return gaps;
}

/** 가까운 길 비용: 경력 연수, 자격 따기는 그보다 크게 (학력·훈련은 바꾸기 어려워 제안하지 않음) */
function gapCost(gap: Gap): number {
  if (gap.kind === "years") return gap.short;
  if (gap.kind === "cert") return 100 + HELD_GRADE_RANK[gap.grade];
  return Number.POSITIVE_INFINITY;
}

export function judgeEligibility(target: TargetGrade | "기능사", answers: EligibilityAnswers): EligibilityResult {
  if (target === "기능사") return { kind: "eligible", clauses: [] };
  const clauses = CLAUSES[target];
  const met = clauses.filter((clause) => gapsOf(clause, answers).length === 0);
  const certain = met.filter((clause) => clause.checks.length === 0);
  if (certain.length > 0) return { kind: "eligible", clauses: certain };
  if (met.length > 0) return { kind: "conditional", clauses: met };

  const costOf = (gaps: Gap[]) => gaps.reduce((sum, gap) => sum + gapCost(gap), 0);
  const nearest = clauses
    .map((clause) => ({ clause, gaps: gapsOf(clause, answers) }))
    .filter(({ gaps }) => Number.isFinite(costOf(gaps)))
    .sort((a, b) => costOf(a.gaps) - costOf(b.gaps) || a.clause.no - b.clause.no)
    .slice(0, NEAREST_LIMIT);
  return { kind: "notYet", nearest };
}
