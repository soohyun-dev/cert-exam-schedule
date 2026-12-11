/*
 * 기술·기능 분야 국가기술자격 응시자격: 「국가기술자격법 시행령」 [별표 4의2] <개정 2022. 2. 17.> (제14조제7항 관련).
 * 조항 번호·내용은 별표 원문 그대로 옮겼다(사용자 승인 2026-12-11).
 * "동일 및 유사 직무분야"와 "관련학과"는 고용노동부 기준이라 여기서 판정하지 않고 확인 항목(checks)으로만 넘긴다.
 */
export const ELIGIBILITY_BASIS = "국가기술자격법 시행령 별표 4의2 (2022. 2. 17. 개정)";

/** 자격 등급 순서: 법 제9조의 등급 나열 순서(기술사·기능장·기사·산업기사·기능사)를 따른다 */
export type HeldGrade = "기능사" | "산업기사" | "기사" | "기능장" | "기술사";
export const HELD_GRADE_RANK: Record<HeldGrade, number> = { 기능사: 1, 산업기사: 2, 기사: 3, 기능장: 4, 기술사: 5 };

export type TargetGrade = "기술사" | "기능장" | "기사" | "산업기사";

export type Education = "highSchool" | "college2Expected" | "college2" | "college3Expected" | "college3" | "universityExpected" | "university";

export type Extra = "foreign" | "contest" | "masterCourse" | "engineerTraining" | "engineerTrainingExpected" | "industrialTraining" | "industrialTrainingExpected";

/** 판정할 수 없어 큐넷에서 확인할 것 */
export type Check = "field" | "major" | "experienceAfter";

export interface Clause {
  no: number;
  /** 별표 원문 요약 (화면 표시) */
  text: string;
  /** 필요한 보유 자격: atLeast는 그 등급 이상, exact는 그 등급 */
  cert?: { grade: HeldGrade; match: "atLeast" | "exact" };
  /** 필요한 실무 경력(년) */
  years?: number;
  /** 이 중 하나의 학력 */
  education?: Education[];
  extra?: Extra[];
  checks: Check[];
}

const UNIVERSITY: Education[] = ["university"];
const UNIVERSITY_OR_EXPECTED: Education[] = ["university", "universityExpected"];
const COLLEGE3: Education[] = ["college3"];
const COLLEGE2: Education[] = ["college2"];

export const CLAUSES: Record<TargetGrade, Clause[]> = {
  기술사: [
    { no: 1, text: "기사 자격 취득 후 동일 및 유사 직무분야에서 4년 이상 실무", cert: { grade: "기사", match: "atLeast" }, years: 4, checks: ["field", "experienceAfter"] },
    { no: 2, text: "산업기사 자격 취득 후 동일 및 유사 직무분야에서 5년 이상 실무", cert: { grade: "산업기사", match: "atLeast" }, years: 5, checks: ["field", "experienceAfter"] },
    { no: 3, text: "기능사 자격 취득 후 동일 및 유사 직무분야에서 7년 이상 실무", cert: { grade: "기능사", match: "atLeast" }, years: 7, checks: ["field", "experienceAfter"] },
    { no: 4, text: "관련학과 대학졸업자등으로 졸업 후 동일 및 유사 직무분야에서 6년 이상 실무", education: UNIVERSITY, years: 6, checks: ["major", "field", "experienceAfter"] },
    { no: 5, text: "동일 및 유사 직무분야의 다른 종목 기술사 등급 자격 취득", cert: { grade: "기술사", match: "exact" }, checks: ["field"] },
    { no: 6, text: "3년제 전문대학 관련학과 졸업자등으로 졸업 후 동일 및 유사 직무분야에서 7년 이상 실무", education: COLLEGE3, years: 7, checks: ["major", "field", "experienceAfter"] },
    { no: 7, text: "2년제 전문대학 관련학과 졸업자등으로 졸업 후 동일 및 유사 직무분야에서 8년 이상 실무", education: COLLEGE2, years: 8, checks: ["major", "field", "experienceAfter"] },
    { no: 8, text: "기사 수준 기술훈련과정 이수 후 동일 및 유사 직무분야에서 6년 이상 실무", extra: ["engineerTraining"], years: 6, checks: ["field", "experienceAfter"] },
    { no: 9, text: "산업기사 수준 기술훈련과정 이수 후 동일 및 유사 직무분야에서 8년 이상 실무", extra: ["industrialTraining"], years: 8, checks: ["field", "experienceAfter"] },
    { no: 10, text: "동일 및 유사 직무분야에서 9년 이상 실무", years: 9, checks: ["field"] },
    { no: 11, text: "외국에서 동일한 종목에 해당하는 자격 취득", extra: ["foreign"], checks: [] },
  ],
  기능장: [
    { no: 1, text: "동일 및 유사 직무분야의 산업기사 또는 기능사 자격 취득 후 기능대학 기능장과정 이수(예정)", cert: { grade: "기능사", match: "atLeast" }, extra: ["masterCourse"], checks: ["field"] },
    { no: 2, text: "산업기사 등급 이상 자격 취득 후 동일 및 유사 직무분야에서 5년 이상 실무", cert: { grade: "산업기사", match: "atLeast" }, years: 5, checks: ["field", "experienceAfter"] },
    { no: 3, text: "기능사 자격 취득 후 동일 및 유사 직무분야에서 7년 이상 실무", cert: { grade: "기능사", match: "atLeast" }, years: 7, checks: ["field", "experienceAfter"] },
    { no: 4, text: "동일 및 유사 직무분야에서 9년 이상 실무", years: 9, checks: ["field"] },
    { no: 5, text: "동일 및 유사 직무분야의 다른 종목 기능장 등급 자격 취득", cert: { grade: "기능장", match: "exact" }, checks: ["field"] },
    { no: 6, text: "외국에서 동일한 종목에 해당하는 자격 취득", extra: ["foreign"], checks: [] },
  ],
  기사: [
    { no: 1, text: "산업기사 등급 이상 자격 취득 후 동일 및 유사 직무분야에서 1년 이상 실무", cert: { grade: "산업기사", match: "atLeast" }, years: 1, checks: ["field", "experienceAfter"] },
    { no: 2, text: "기능사 자격 취득 후 동일 및 유사 직무분야에서 3년 이상 실무", cert: { grade: "기능사", match: "atLeast" }, years: 3, checks: ["field", "experienceAfter"] },
    { no: 3, text: "동일 및 유사 직무분야의 다른 종목 기사 등급 이상 자격 취득", cert: { grade: "기사", match: "atLeast" }, checks: ["field"] },
    { no: 4, text: "관련학과 대학졸업자등 또는 그 졸업예정자", education: UNIVERSITY_OR_EXPECTED, checks: ["major"] },
    { no: 5, text: "3년제 전문대학 관련학과 졸업자등으로 졸업 후 동일 및 유사 직무분야에서 1년 이상 실무", education: COLLEGE3, years: 1, checks: ["major", "field", "experienceAfter"] },
    { no: 6, text: "2년제 전문대학 관련학과 졸업자등으로 졸업 후 동일 및 유사 직무분야에서 2년 이상 실무", education: COLLEGE2, years: 2, checks: ["major", "field", "experienceAfter"] },
    { no: 7, text: "동일 및 유사 직무분야의 기사 수준 기술훈련과정 이수자 또는 이수예정자", extra: ["engineerTraining", "engineerTrainingExpected"], checks: ["field"] },
    { no: 8, text: "산업기사 수준 기술훈련과정 이수 후 동일 및 유사 직무분야에서 2년 이상 실무", extra: ["industrialTraining"], years: 2, checks: ["field", "experienceAfter"] },
    { no: 9, text: "동일 및 유사 직무분야에서 4년 이상 실무", years: 4, checks: ["field"] },
    { no: 10, text: "외국에서 동일한 종목에 해당하는 자격 취득", extra: ["foreign"], checks: [] },
  ],
  산업기사: [
    { no: 1, text: "기능사 등급 이상 자격 취득 후 동일 및 유사 직무분야에서 1년 이상 실무", cert: { grade: "기능사", match: "atLeast" }, years: 1, checks: ["field", "experienceAfter"] },
    { no: 2, text: "동일 및 유사 직무분야의 다른 종목 산업기사 등급 이상 자격 취득", cert: { grade: "산업기사", match: "atLeast" }, checks: ["field"] },
    { no: 3, text: "관련학과 2년제 또는 3년제 전문대학졸업자등 또는 그 졸업예정자", education: ["college2", "college2Expected", "college3", "college3Expected"], checks: ["major"] },
    { no: 4, text: "관련학과 대학졸업자등 또는 그 졸업예정자", education: UNIVERSITY_OR_EXPECTED, checks: ["major"] },
    { no: 5, text: "동일 및 유사 직무분야의 산업기사 수준 기술훈련과정 이수자 또는 이수예정자", extra: ["industrialTraining", "industrialTrainingExpected"], checks: ["field"] },
    { no: 6, text: "동일 및 유사 직무분야에서 2년 이상 실무", years: 2, checks: ["field"] },
    { no: 7, text: "고용노동부령으로 정하는 기능경기대회 입상자", extra: ["contest"], checks: [] },
    { no: 8, text: "외국에서 동일한 종목에 해당하는 자격 취득", extra: ["foreign"], checks: [] },
  ],
};

export const CHECK_LABEL: Record<Check, string> = {
  field: "응시하려는 종목과 같은(유사) 직무분야인지",
  major: "전공이 그 종목의 관련학과인지",
  experienceAfter: "경력이 자격 취득·졸업·이수 뒤의 기간인지",
};
