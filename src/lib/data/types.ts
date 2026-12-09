/** 날짜는 모두 Asia/Seoul 기준 달력 날짜 'YYYY-MM-DD' 문자열로 보관한다. */
export type IsoDate = string;

export interface Period {
  start: IsoDate;
  end: IsoDate;
}

/** 국가기술자격 5개 등급 + 국가전문자격(세무사·공인노무사 등)은 한 묶음 */
export type Grade = "기술사" | "기능장" | "기사" | "산업기사" | "기능사" | "전문자격";

/** 국가기술자격 등급 (응시자 통계는 이 등급만 있다) */
export const TECHNICAL_GRADES: Grade[] = ["기술사", "기능장", "기사", "산업기사", "기능사"];
export const PROFESSIONAL_GRADE: Grade = "전문자격";
export const GRADES: Grade[] = [...TECHNICAL_GRADES, PROFESSIONAL_GRADE];

/** API의 자격 구분 코드: T=국가기술자격, S=국가전문자격 */
export type QualificationCategory = "T" | "S";

export function categoryOf(grade: Grade): QualificationCategory {
  return grade === PROFESSIONAL_GRADE ? "S" : "T";
}

/**
 * 국가전문자격의 한 단계(1차·2차·3차·면접·필기·실기). 한 행이 한 단계로 온다.
 * 국가기술자격은 이 값 없이 필기/실기 필드만 쓴다.
 */
export interface ExamStage {
  /** 예: "1차", "면접" */
  label: string;
  reg: Period | null;
  exam: Period | null;
  pass: IsoDate | null;
}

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
  /**
   * 국가전문자격만: 단계 목록(시험일 순). 위의 필기/실기 필드에도 1·2단계를 채워 두지만
   * 3단계 이상과 단계 이름은 여기에만 있으므로 화면·일정은 schedule/stages.ts의 stagesOf로 읽는다.
   */
  stages?: ExamStage[];
}

/** 종목 (국가기술자격 또는 국가전문자격) */
export interface Qualification {
  jmCd: string;
  name: string;
  slug: string;
  grade: Grade;
  /** 대직무분야명, 예: "전기.전자". 국가전문자격은 자격 계열명(예: "관광통역안내사") */
  field: string;
  /** 중직무분야명 */
  subField: string;
}

export interface Exam extends Qualification {
  rounds: ExamRound[];
}
