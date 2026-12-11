import { GRADES, PROFESSIONAL_GRADE, type ExamRound, type Grade, type IsoDate, type Qualification } from "../data/types";
import { monthRangeOf } from "./date";
import { lastDateOf } from "./round";
import { roundTitleOf } from "./roundName";

export interface QualificationLink {
  name: string;
  slug: string;
}

/** 같은 일정을 쓰는 종목들의 묶음 (예: 기사 2026년 제3회 → 168개 종목) */
export interface RoundGroup {
  key: string;
  /** 예: "기사·산업기사 2026년 제3회" */
  title: string;
  /** 연도·회차를 뺀 묶음 이름. 예: "기사·산업기사", "공인노무사" */
  label: string;
  /** 묶음에 든 종목들의 등급 (등급 필터용) */
  grades: Grade[];
  round: ExamRound;
  qualificationCount: number;
  /** 인기 순으로 앞쪽 몇 개 종목 */
  examples: QualificationLink[];
}

export interface QualificationRounds {
  qualification: Qualification;
  rounds: ExamRound[];
}

const DEFAULT_EXAMPLE_LIMIT = 4;

/**
 * 종목별 일정을 회차 단위로 묶는다. 일정이 완전히 같은 회차끼리 한 묶음이다.
 * 메인 화면에서 같은 일정을 수백 번 반복해 보여주지 않기 위함.
 */
export function buildRoundGroups(
  entries: QualificationRounds[],
  popularNames: string[] = [],
  exampleLimit = DEFAULT_EXAMPLE_LIMIT,
): RoundGroup[] {
  const groups = new Map<string, { round: ExamRound; qualifications: Qualification[] }>();
  for (const { qualification, rounds } of entries) {
    for (const round of rounds) {
      const signature = JSON.stringify(round);
      const group = groups.get(signature) ?? { round, qualifications: [] };
      group.qualifications.push(qualification);
      groups.set(signature, group);
    }
  }

  return [...groups.entries()].map(([signature, { round, qualifications }]) => {
    const grades = gradesOf(qualifications);
    const label = groupLabelOf(qualifications, grades);
    return {
      key: `${round.year}-${round.round}-${hashOf(signature)}`,
      title: `${label} ${roundTitleOf(round.year, round.round)}`,
      label,
      grades,
      round,
      qualificationCount: qualifications.length,
      examples: byPopularity(qualifications, popularNames)
        .slice(0, exampleLimit)
        .map(({ name, slug }) => ({ name, slug })),
    };
  });
}

/** 묶음 키 → 묶음에 든 전체 종목 (인기 순). 홈 카드의 "외 N개 종목"을 펼칠 때 받는 정적 색인용 */
export type RoundGroupMembers = Record<string, QualificationLink[]>;

export function roundGroupMembersOf(entries: QualificationRounds[], popularNames: string[] = []): RoundGroupMembers {
  return Object.fromEntries(buildRoundGroups(entries, popularNames, Infinity).map((group) => [group.key, group.examples]));
}

/**
 * 묶음 이름. 국가기술자격은 등급(예: "기사·산업기사"), 국가전문자격은 등급이 하나뿐이라
 * 자격 계열명(예: "공인노무사", "관광통역안내사")으로 부른다.
 */
function groupLabelOf(qualifications: Qualification[], grades: Grade[]): string {
  const isProfessionalOnly = grades.length === 1 && grades[0] === PROFESSIONAL_GRADE;
  if (!isProfessionalOnly) return grades.join("·");
  return [...new Set(qualifications.map((q) => q.field))].join("·");
}

/** 묶음에 든 등급들을 등급 순서대로 */
function gradesOf(qualifications: Qualification[]): Grade[] {
  const grades = new Set<Grade>(qualifications.map((q) => q.grade));
  return GRADES.filter((g) => grades.has(g));
}

function byPopularity(qualifications: Qualification[], popularNames: string[]): Qualification[] {
  const rank = (q: Qualification) => {
    const index = popularNames.indexOf(q.name);
    return index === -1 ? popularNames.length : index;
  };
  return [...qualifications].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "ko"));
}

/** 짧고 안정적인 문자열 해시 (React key용, djb2) */
function hashOf(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/**
 * 홈은 이번 달 이후 일정만 보여 준다(접수 중·다가오는 접수·이번 달 시험·오늘 발표).
 * 이번 달 1일 전에 모두 끝난 회차 묶음은 브라우저로 보내지 않는다(홈 데이터의 절반 가까이). 브라우저의 오늘은 빌드 날 이후뿐이라 안전.
 */
export function groupsStillShown(groups: RoundGroup[], renderedOn: IsoDate): RoundGroup[] {
  const monthStart = monthRangeOf(renderedOn).start;
  return groups.filter((group) => {
    const last = lastDateOf(group.round);
    return last !== null && last >= monthStart;
  });
}
