import type { ExamRound, Period } from "../data/types";

export type RegistrationKind = "필기 원서접수" | "필기 추가접수" | "실기 원서접수";
export type ExamKind = "필기시험" | "실기시험";
export type ResultKind = "필기 합격발표" | "최종 합격발표";

export interface ScheduleWindow<K extends string = string> {
  kind: K;
  period: Period;
}

/** 회차의 원서접수 기간들 */
export function registrationWindows(round: ExamRound): ScheduleWindow<RegistrationKind>[] {
  const windows: [RegistrationKind, Period | null][] = [
    ["필기 원서접수", round.writtenReg],
    ["필기 추가접수", round.writtenRegExtra],
    ["실기 원서접수", round.practicalReg],
  ];
  return withPeriods(windows);
}

/** 회차의 시험 기간들 */
export function examWindows(round: ExamRound): ScheduleWindow<ExamKind>[] {
  const windows: [ExamKind, Period | null][] = [
    ["필기시험", round.writtenExam],
    ["실기시험", round.practicalExam],
  ];
  return withPeriods(windows);
}

/** 회차의 합격발표일들 (하루짜리 기간) */
export function resultWindows(round: ExamRound): ScheduleWindow<ResultKind>[] {
  const day = (date: string | null): Period | null => (date ? { start: date, end: date } : null);
  const windows: [ResultKind, Period | null][] = [
    ["필기 합격발표", day(round.writtenPass)],
    ["최종 합격발표", day(round.finalPass)],
  ];
  return withPeriods(windows);
}

function withPeriods<K extends string>(windows: [K, Period | null][]): ScheduleWindow<K>[] {
  return windows.filter((w): w is [K, Period] => w[1] !== null).map(([kind, period]) => ({ kind, period }));
}
