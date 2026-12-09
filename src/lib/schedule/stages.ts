import type { ExamRound, ExamStage, IsoDate, Period } from "../data/types";

/** 화면·일정에 쓰는 단계 하나. 이름과 일정 ID 조각까지 정해 둔다 */
export interface StageRegistration {
  period: Period;
  /** 추가(빈자리) 접수 */
  isExtra: boolean;
  /** 예: "필기 원서접수", "1차 원서접수" */
  label: string;
  /** 캘린더 일정 ID 조각. 구독자의 일정이 바뀌지 않도록 국가기술자격 값은 예전과 같게 유지 */
  uidKey: string;
}

export interface RoundStage {
  /** 예: "필기", "실기", "1차", "면접" */
  label: string;
  registrations: StageRegistration[];
  exam: Period | null;
  /** 예: "필기시험", "1차 시험", "면접시험" */
  examLabel: string;
  examUidKey: string;
  pass: IsoDate | null;
  /** 예: "필기 합격발표", "최종 합격발표" */
  passLabel: string;
  passUidKey: string;
}

/** 회차의 단계 목록 (시험 순서대로). 일정이 하나도 없는 단계는 뺀다 */
export function stagesOf(round: ExamRound): RoundStage[] {
  const stages = round.stages ? professionalStages(round.stages) : technicalStages(round);
  return stages.filter((s) => s.registrations.length > 0 || s.exam !== null || s.pass !== null);
}

const registration = (period: Period | null, label: string, uidKey: string, isExtra = false): StageRegistration[] =>
  period ? [{ period, label, uidKey, isExtra }] : [];

/** 국가기술자격: 필기(정기·추가 접수) → 실기. 이름·ID는 예전 화면·구독 피드와 같다 */
function technicalStages(round: ExamRound): RoundStage[] {
  return [
    {
      label: "필기",
      registrations: [
        ...registration(round.writtenReg, "필기 원서접수", "written-reg"),
        ...registration(round.writtenRegExtra, "필기 추가접수", "written-reg-extra", true),
      ],
      exam: round.writtenExam,
      examLabel: "필기시험",
      examUidKey: "written-exam",
      pass: round.writtenPass,
      passLabel: "필기 합격발표",
      passUidKey: "written-pass",
    },
    {
      label: "실기",
      registrations: registration(round.practicalReg, "실기 원서접수", "practical-reg"),
      exam: round.practicalExam,
      examLabel: "실기시험",
      examUidKey: "practical-exam",
      pass: round.finalPass,
      passLabel: "최종 합격발표",
      passUidKey: "final-pass",
    },
  ];
}

/** 국가전문자격: 단계가 여러 개면 마지막 발표를 '최종 합격발표'로 부른다 */
function professionalStages(stages: ExamStage[]): RoundStage[] {
  return stages.map((stage, index) => {
    const key = `stage${index + 1}`;
    const isFinal = stages.length > 1 && index === stages.length - 1;
    return {
      label: stage.label,
      registrations: registration(stage.reg, `${stage.label} 원서접수`, `${key}-reg`),
      exam: stage.exam,
      examLabel: examLabelOf(stage.label),
      examUidKey: `${key}-exam`,
      pass: stage.pass,
      passLabel: isFinal ? "최종 합격발표" : `${stage.label} 합격발표`,
      passUidKey: `${key}-pass`,
    };
  });
}

/** "1차" → "1차 시험", "면접" → "면접시험", "필기" → "필기시험" */
export function examLabelOf(stageLabel: string): string {
  return /\d차$/.test(stageLabel) ? `${stageLabel} 시험` : `${stageLabel}시험`;
}
