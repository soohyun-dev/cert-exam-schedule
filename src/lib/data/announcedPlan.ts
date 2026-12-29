import { announcedGradeOf, getEntry, type AnnouncedGrade, type Snapshot } from "./snapshot";
import type { ExamRound, IsoDate, Period, Qualification } from "./types";

/*
 * 큐넷 국가기술자격 검정 시행계획 공고(연 1회, 전년도 11~12월)를 옮긴 data/announced-plan.json.
 * 시험일정 API에 그해 회차가 들어오기 전에만 쓰고, API에 하나라도 들어오면 그 종목은 API 값만 쓴다.
 * 등급·회차별 날짜는 공고의 "검정 시행일정" 표, 종목별 회차는 "등급 및 종목별 시행회" 표를 옮긴 것.
 */

export interface PlanSource {
  /** 예: "2027년도 국가기술자격 검정 시행계획" */
  title: string;
  /** 예: "공고 제2026-195호" */
  notice: string;
  announcedOn: IsoDate;
  /** 공고 기준 안내 뒤에 붙이는 말. 없으면 "종목별 시험일은 원서접수 때 확인할 수 있어요" */
  caveat?: string;
}

/** 등급·회차별 일정 (산업기사·서비스 분야는 기사 회차를 같이 쓴다) */
export interface PlanRound {
  grade: AnnouncedGrade;
  round: number;
  writtenReg: Period | null;
  writtenExam: Period | null;
  writtenPass: IsoDate | null;
  practicalReg: Period;
  practicalExam: Period;
  /** 실기 1차 합격자 발표(현지채점 종목). 시험일정 API도 이 날짜를 준다 */
  finalPass: IsoDate;
  /** 실기 2차 합격자 발표(중앙채점 종목). 공고에 1차·2차가 나뉜 회차만 */
  finalPassSecond?: IsoDate;
}

/** 종목별 시행회 (공고 표 원문의 종목명을 사이트 종목코드로 맞춘 것) */
export interface PlanMember {
  /** 확인용 종목명 (사이트 종목명) */
  name: string;
  rounds: number[];
  /** 공고에 "미시행"(그해 정기검정 없음) */
  notHeld?: true;
  /** 공고에 "상시"(상시 시험 일정은 공고에 없어 API를 기다린다) */
  always?: true;
  /** 공고의 시행구분 "-"(필기시험이 없는 종목) */
  noWritten?: true;
}

export interface AnnouncedPlan {
  year: number;
  source: PlanSource;
  rounds: PlanRound[];
  members: Record<string, PlanMember>;
}

export function parseAnnouncedPlan(text: string): AnnouncedPlan {
  const plan = JSON.parse(text) as AnnouncedPlan;
  if (!Number.isInteger(plan.year) || !plan.source?.announcedOn || !Array.isArray(plan.rounds) || typeof plan.members !== "object") {
    throw new Error("시행계획 공고 파일 형식이 맞지 않습니다");
  }
  return plan;
}

/** 공고 표의 한 회차를 시험일정 API와 같은 모양의 회차로 */
function toExamRound(plan: AnnouncedPlan, round: PlanRound, noWritten: boolean): ExamRound {
  return {
    year: plan.year,
    round: round.round,
    description: `국가기술자격 ${round.grade} (${plan.year}년도 제${round.round}회)`,
    writtenReg: noWritten ? null : round.writtenReg,
    // 추가(빈자리) 접수 기간은 공고에 없고 회차 접수 안내에서 정해진다
    writtenRegExtra: null,
    writtenExam: noWritten ? null : round.writtenExam,
    writtenPass: noWritten ? null : round.writtenPass,
    practicalReg: round.practicalReg,
    practicalExam: round.practicalExam,
    finalPass: round.finalPass,
  };
}

function planRoundOf(plan: AnnouncedPlan, grade: AnnouncedGrade, round: number): PlanRound | undefined {
  return plan.rounds.find((candidate) => candidate.grade === grade && candidate.round === round);
}

/** 종목의 공고 회차들. 공고에 없는 종목이면 null */
export function planRoundsOf(plan: AnnouncedPlan, qualification: Qualification): ExamRound[] | null {
  const member = plan.members[qualification.jmCd];
  if (!member) return null;
  const grade = announcedGradeOf(qualification.grade);
  return member.rounds.flatMap((round) => {
    const planRound = planRoundOf(plan, grade, round);
    return planRound ? [toExamRound(plan, planRound, member.noWritten === true)] : [];
  });
}

/** 회차표 아래 안내용: 공고 출처와 실기 2차 발표일 */
export interface PlanAnnouncement {
  source: PlanSource;
  /** 그해 정기검정이 없음(공고의 "미시행") */
  notHeld: boolean;
  secondPasses: { round: number; date: IsoDate }[];
}

export function planAnnouncementOf(plan: AnnouncedPlan, qualification: Qualification): PlanAnnouncement | null {
  const member = plan.members[qualification.jmCd];
  if (!member) return null;
  const grade = announcedGradeOf(qualification.grade);
  const secondPasses = member.rounds.flatMap((round) => {
    const date = planRoundOf(plan, grade, round)?.finalPassSecond;
    return date ? [{ round, date }] : [];
  });
  return { source: plan.source, notHeld: member.notHeld === true, secondPasses };
}

/**
 * 스냅샷에 그해 회차가 없는 종목만 공고 회차로 채운다(API가 우선).
 * 상시 시험 종목은 공고에 회차가 없어 그대로 둔다(직전 해 기준 예상 시기를 보여 줌).
 * 읽을 때만 쓰고 스냅샷 파일에는 저장하지 않는다.
 */
export function withAnnouncedPlan(snapshot: Snapshot, plan: AnnouncedPlan | null): Snapshot {
  if (!plan || !snapshot.years.includes(plan.year)) return snapshot;
  for (const qualification of snapshot.qualifications) {
    const member = plan.members[qualification.jmCd];
    if (!member || member.always) continue;
    if ((getEntry(snapshot, qualification.jmCd, plan.year)?.rounds.length ?? 0) > 0) continue;
    const rounds = planRoundsOf(plan, qualification) ?? [];
    if (rounds.length === 0 && !member.notHeld) continue;
    snapshot.schedules[qualification.jmCd] ??= {};
    snapshot.schedules[qualification.jmCd][String(plan.year)] = { rounds, fromPlan: true, ...(member.notHeld && rounds.length === 0 && { notHeld: true }) };
  }
  return snapshot;
}
