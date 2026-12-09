import type { ExamRound, Period } from "../data/types";
import { stagesOf } from "./stages";

/** 예: "필기 원서접수", "필기 추가접수", "1차 원서접수" */
export type RegistrationKind = string;
/** 예: "필기시험", "1차 시험" */
export type ExamKind = string;
/** 예: "필기 합격발표", "최종 합격발표" */
export type ResultKind = string;

export interface ScheduleWindow<K extends string = string> {
  kind: K;
  period: Period;
}

/** 회차의 원서접수 기간들 */
export function registrationWindows(round: ExamRound): ScheduleWindow<RegistrationKind>[] {
  return stagesOf(round).flatMap((stage) => stage.registrations.map((r) => ({ kind: r.label, period: r.period })));
}

/** 회차의 시험 기간들 */
export function examWindows(round: ExamRound): ScheduleWindow<ExamKind>[] {
  return stagesOf(round).flatMap((stage) => (stage.exam ? [{ kind: stage.examLabel, period: stage.exam }] : []));
}

/** 회차의 합격발표일들 (하루짜리 기간) */
export function resultWindows(round: ExamRound): ScheduleWindow<ResultKind>[] {
  return stagesOf(round).flatMap((stage) =>
    stage.pass
      ? [
          {
            kind: stage.passLabel,
            period: { start: stage.pass, end: stage.pass },
          },
        ]
      : [],
  );
}
