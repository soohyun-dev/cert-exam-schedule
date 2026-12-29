import type { PlanAnnouncement, PlanSource } from "./announcedPlan";
import { getEntry, type Snapshot } from "./snapshot";
import type { ExamRound, ExamStage, Qualification } from "./types";

/*
 * 큐넷 국가전문자격시험 시행일정 사전 공고(연 1회, 전년도 12월)를 옮긴 data/announced-plan-professional.json.
 * 국가기술자격 공고(announcedPlan.ts)와 같이, 시험일정 API에 그해 회차가 들어오기 전에만 쓰고 API가 우선이다.
 * 접수 기간은 시험일정 API와 같은 모양(정기 접수 시작 ~ 빈자리 접수 마감)으로 옮겼다.
 * 공고에 회차 번호·세부 종목·등급이 분명하지 않은 자격은 넣지 않았다(직전 해 기준 예상 시기를 보여 줌).
 */

/** 같은 일정을 쓰는 자격들이 공유하는 회차 일정 (예: 경매사 6개 종목) */
export interface ProfessionalPlanRound {
  round: number;
  stages: ExamStage[];
}

export interface ProfessionalPlanMember {
  /** 확인용 종목명 (사이트 종목명) */
  name: string;
  /** plans의 키 */
  plan?: string;
  /** 공고에 "미시행"(격년 시행 등) */
  notHeld?: true;
}

export interface ProfessionalPlan {
  year: number;
  source: PlanSource;
  plans: Record<string, ProfessionalPlanRound>;
  members: Record<string, ProfessionalPlanMember>;
}

export function parseProfessionalPlan(text: string): ProfessionalPlan {
  const plan = JSON.parse(text) as ProfessionalPlan;
  if (!Number.isInteger(plan.year) || !plan.source?.announcedOn || typeof plan.plans !== "object" || typeof plan.members !== "object") {
    throw new Error("국가전문자격 시행일정 공고 파일 형식이 맞지 않습니다");
  }
  return plan;
}

/** 시험일정 API의 국가전문자격 회차와 같은 모양으로 (schedule.ts toProfessionalRound와 같은 필드 채움) */
function toExamRound(year: number, { round, stages }: ProfessionalPlanRound): ExamRound {
  const [first, second] = stages;
  return {
    year,
    round,
    description: `전문자격 (${year}년도 ${round}회)`,
    writtenReg: first?.reg ?? null,
    writtenRegExtra: null,
    writtenExam: first?.exam ?? null,
    writtenPass: first?.pass ?? null,
    practicalReg: second?.reg ?? null,
    practicalExam: second?.exam ?? null,
    finalPass: stages.length > 1 ? (stages.at(-1)?.pass ?? null) : null,
    stages,
  };
}

/** 종목의 공고 회차. 공고에 없거나 미시행이면 빈 배열 */
export function professionalPlanRoundsOf(plan: ProfessionalPlan, jmCd: string): ExamRound[] {
  const key = plan.members[jmCd]?.plan;
  const planRound = key ? plan.plans[key] : undefined;
  return planRound ? [toExamRound(plan.year, planRound)] : [];
}

export function professionalAnnouncementOf(plan: ProfessionalPlan, qualification: Pick<Qualification, "jmCd">): PlanAnnouncement | null {
  const member = plan.members[qualification.jmCd];
  if (!member) return null;
  return { source: plan.source, notHeld: member.notHeld === true, secondPasses: [] };
}

/** 스냅샷에 그해 회차가 없는 종목만 공고 회차로 채운다(API가 우선). 읽을 때만 쓰고 파일에는 저장하지 않는다 */
export function withProfessionalPlan(snapshot: Snapshot, plan: ProfessionalPlan | null): Snapshot {
  if (!plan || !snapshot.years.includes(plan.year)) return snapshot;
  for (const qualification of snapshot.qualifications) {
    const member = plan.members[qualification.jmCd];
    if (!member) continue;
    if ((getEntry(snapshot, qualification.jmCd, plan.year)?.rounds.length ?? 0) > 0) continue;
    const rounds = professionalPlanRoundsOf(plan, qualification.jmCd);
    if (rounds.length === 0 && !member.notHeld) continue;
    snapshot.schedules[qualification.jmCd] ??= {};
    snapshot.schedules[qualification.jmCd][String(plan.year)] = { rounds, fromPlan: true, ...(member.notHeld && rounds.length === 0 && { notHeld: true }) };
  }
  return snapshot;
}
