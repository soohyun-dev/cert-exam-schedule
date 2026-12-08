/** 날짜는 모두 Asia/Seoul 기준 달력 날짜 'YYYY-MM-DD' 문자열로 보관한다. */
export type IsoDate = string;

export interface Period {
  start: IsoDate;
  end: IsoDate;
}

export type Grade = "기술사" | "기능장" | "기사" | "산업기사" | "기능사";

export const GRADES: Grade[] = ["기술사", "기능장", "기사", "산업기사", "기능사"];

/** 한 종목의 한 회차 일정 */
export interface ExamRound {
  year: number;
  /** 시행회차(implSeq). 0이면 실기 단독 회차 등 특수 회차 */
  round: number;
  /** API의 description 원문. 예: "국가기술자격 기사 (2026년도 제1회)" */
  description: string;
  /** 필기 원서접수(정기) */
  writtenReg: Period | null;
  /** 필기 추가(빈자리) 원서접수. 같은 회차의 두 번째 행에서 온다. */
  writtenRegExtra: Period | null;
  writtenExam: Period | null;
  writtenPass: IsoDate | null;
  practicalReg: Period | null;
  practicalExam: Period | null;
  finalPass: IsoDate | null;
}

/** 국가기술자격 종목 */
export interface Qualification {
  jmCd: string;
  name: string;
  slug: string;
  grade: Grade;
  /** 대직무분야명, 예: "전기.전자" */
  field: string;
  /** 중직무분야명 */
  subField: string;
}

export interface Exam extends Qualification {
  rounds: ExamRound[];
}
