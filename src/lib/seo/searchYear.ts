import type { ExamRound, IsoDate } from "../data/types";
import { lastDateOf } from "../schedule/round";

/*
 * 검색 제목에 앞세울 해. 올해 일정이 모두 끝나면 사람들은 "내년 시험일정"을 찾는다(12월에 "2027 정보처리기사").
 * 내년이 공고 전이면 "예상"을 붙여 확정 일정처럼 보이지 않게 한다(작년 일정 기준 참고·예상 원칙).
 */
export interface SearchYear {
  /** 제목에 앞세울 해 */
  year: number;
  /** 올해(페이지 기준 해) */
  baseYear: number;
  /** 앞세운 해가 공고 전이라 예상 시기만 있음 */
  isEstimate: boolean;
}

interface YearRounds {
  year: number;
  rounds: ExamRound[];
  /** 시행계획 공고에 그해 "미시행"으로 나온 종목이면 notHeld */
  announcement?: { notHeld: boolean } | null;
}

function isYearOver(rounds: ExamRound[], today: IsoDate): boolean {
  return rounds.every((round) => {
    const last = lastDateOf(round);
    return last === null || last < today;
  });
}

export function searchYearOf(years: YearRounds[], baseYear: number, today: IsoDate): SearchYear {
  const base = years.find((y) => y.year === baseYear);
  const next = years.find((y) => y.year === baseYear + 1);
  // 내년에 시험이 없다고 공고된 종목은 내년을 앞세우지 않는다(예상 시기도 없음)
  const isNextYearNotHeld = next?.announcement?.notHeld === true && next.rounds.length === 0;
  const shouldLeadNextYear = base !== undefined && base.rounds.length > 0 && isYearOver(base.rounds, today) && !isNextYearNotHeld;
  if (!shouldLeadNextYear) return { year: baseYear, baseYear, isEstimate: false };
  return { year: baseYear + 1, baseYear, isEstimate: (next?.rounds.length ?? 0) === 0 };
}

/** 페이지 제목의 연도 부분. 예: "2026", "2027", "2027 예상·2026" */
export function searchYearLabel({ year, baseYear, isEstimate }: SearchYear): string {
  if (year === baseYear) return String(year);
  return isEstimate ? `${year} 예상·${baseYear}` : String(year);
}
