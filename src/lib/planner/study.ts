import type { ExamRound, IsoDate } from "../data/types";
import { daysBetween } from "../schedule/date";
import { stagesOf } from "../schedule/stages";

/*
 * 시험 준비 기간 계산기: 오늘부터 시험 전날까지, 내가 정한 공부 속도(하루 몇 시간, 일주일 며칠)로
 * 공부할 수 있는 날과 총 시간을 계산한다. "몇 시간이면 합격" 같은 기준은 근거 데이터가 없어 말하지 않는다.
 */
export interface StudyPace {
  hoursPerDay: number;
  daysPerWeek: number;
}

export const HOURS_PER_DAY_OPTIONS = [1, 2, 3, 4, 6, 8] as const;
export const DAYS_PER_WEEK_OPTIONS = [3, 5, 6, 7] as const;
export const DEFAULT_PACE: StudyPace = { hoursPerDay: 2, daysPerWeek: 5 };
const DAYS_IN_WEEK = 7;

export interface StudyEstimate {
  /** 시험 이름. 예: "필기시험" */
  label: string;
  examDate: IsoDate;
  studyDays: number;
  totalHours: number;
}

/** 아직 시작하지 않은 시험마다: 시험 전날까지 공부할 수 있는 날과 총 시간 */
export function studyEstimates(round: ExamRound, today: IsoDate, { hoursPerDay, daysPerWeek }: StudyPace): StudyEstimate[] {
  return stagesOf(round)
    .filter((stage) => stage.exam !== null && stage.exam.start > today)
    .map((stage) => {
      const examDate = stage.exam!.start;
      const studyDays = Math.round((daysBetween(today, examDate) * daysPerWeek) / DAYS_IN_WEEK);
      return { label: stage.examLabel, examDate, studyDays, totalHours: studyDays * hoursPerDay };
    });
}

function isOption(options: readonly number[], value: unknown): value is number {
  return typeof value === "number" && options.includes(value);
}

export function parsePace(raw: string | null): StudyPace {
  if (!raw) return DEFAULT_PACE;
  try {
    const { hoursPerDay, daysPerWeek } = JSON.parse(raw) as Record<string, unknown>;
    return {
      hoursPerDay: isOption(HOURS_PER_DAY_OPTIONS, hoursPerDay) ? hoursPerDay : DEFAULT_PACE.hoursPerDay,
      daysPerWeek: isOption(DAYS_PER_WEEK_OPTIONS, daysPerWeek) ? daysPerWeek : DEFAULT_PACE.daysPerWeek,
    };
  } catch {
    return DEFAULT_PACE;
  }
}
