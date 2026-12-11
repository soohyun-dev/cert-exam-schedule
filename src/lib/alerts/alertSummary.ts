import type { ExamRound, IsoDate } from "../data/types";
import { stagesOf } from "../schedule/stages";

/*
 * 알림 카드 안내 문구: 그 회차에 아직 남은 알림만 말한다
 * (합격발표만 남은 회차에 "원서접수 시작·마감"을 말하지 않게). 알림 규칙은 calendar/events.ts의 alarmsOf와 같다.
 */

interface RemainingAlerts {
  /** 접수 시작 알림이 남음 (아직 시작 전) */
  hasRegistrationStart: boolean;
  /** 접수 마감 알림이 남음 (마감일이 오늘 이후) */
  hasRegistrationEnd: boolean;
  hasExam: boolean;
  hasPass: boolean;
}

function remainingAlertsOf(round: ExamRound, today: IsoDate): RemainingAlerts {
  const stages = stagesOf(round);
  const registrations = stages.flatMap((stage) => stage.registrations);
  return {
    hasRegistrationStart: registrations.some((registration) => registration.period.start > today),
    hasRegistrationEnd: registrations.some((registration) => registration.period.end >= today),
    hasExam: stages.some((stage) => stage.exam !== null && stage.exam.start > today),
    hasPass: stages.some((stage) => stage.pass !== null && stage.pass >= today),
  };
}

function registrationPhrase({ hasRegistrationStart, hasRegistrationEnd }: RemainingAlerts): string | null {
  if (hasRegistrationStart) return "원서접수 시작·마감";
  if (hasRegistrationEnd) return "원서접수 마감";
  return null;
}

/** 예: "원서접수 시작·마감, 시험 전날, 합격발표 날 아침에 알려 드려요." / "합격발표 날 아침에 알려 드려요." */
export function alertSummaryOf(round: ExamRound, today: IsoDate): string {
  const remaining = remainingAlertsOf(round, today);
  const parts = [registrationPhrase(remaining), remaining.hasExam ? "시험 전날" : null, remaining.hasPass ? "합격발표 날 아침" : null].filter(
    (part): part is string => part !== null,
  );
  if (parts.length === 0) return "남은 일정이 없어요.";
  return `${parts.join(", ")}에 알려 드려요.`;
}
