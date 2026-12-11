import type { ExamRound, IsoDate } from "../data/types";
import { addDays } from "./date";
import { stagesOf } from "./stages";
import { getRoundStatus, lastPassDate, type RoundStatus } from "./status";

/** 이 날짜(포함)부터 다음 단계 전날까지의 상태 */
export interface StatusStep {
  from: IsoDate;
  status: RoundStatus;
}

/** 가장 이른 날짜보다 앞서는 값 (문자열 비교) */
const BEGINNING: IsoDate = "0000-01-01";

/**
 * 회차 상태를 날짜 구간으로 미리 계산한다. 상태는 접수·시험 기간의 시작일과 끝난 다음 날, 마지막 발표 다음 날에만 바뀌므로
 * 그 날짜들에서만 계산하면 모든 날짜의 상태와 같다. 브라우저에는 회차 전체 대신 이 짧은 목록만 보낸다
 * (상시 시험 종목은 회차가 40개가 넘어 페이지가 수백 KB가 됐다).
 */
export function roundStatusTimeline(round: ExamRound): StatusStep[] {
  const steps: StatusStep[] = [];
  for (const date of [BEGINNING, ...changeDates(round)]) {
    const status = getRoundStatus(round, date);
    const previous = steps.at(-1)?.status;
    // 같은 객체(COMPLETED 등)를 여러 번 넣으면 RSC 직렬화가 긴 참조 경로 문자열로 바꿔 오히려 커진다 → 복사
    if (!previous || !isSameStatus(previous, status)) steps.push({ from: date, status: { ...status } });
  }
  return steps;
}

/**
 * 브라우저로 보내는 짧은 꼴: [시작일, 배지, 단계, 추가 접수면 1]. 상시 시험 종목은 구간이 260여 개라
 * 키 이름(from·status·badge·stage)만으로 페이지가 1KB 가까이 커져 튜플로 보낸다.
 */
export type CompactStatusStep = [from: IsoDate, badge: RoundStatus["badge"], stage: RoundStatus["stage"], extra?: 1];

export const compactTimeline = (timeline: StatusStep[]): CompactStatusStep[] =>
  timeline.map(({ from, status }) => (status.extra ? [from, status.badge, status.stage, 1] : [from, status.badge, status.stage]));

export const expandTimeline = (compact: CompactStatusStep[]): StatusStep[] =>
  compact.map(([from, badge, stage, extra]) => ({ from, status: extra ? { badge, stage, extra: true } : { badge, stage } }));

/** 오늘의 상태: 시작일이 오늘 이전인 마지막 구간 */
export function statusOn(timeline: StatusStep[], today: IsoDate): RoundStatus {
  return timeline.filter((step) => step.from <= today).at(-1)!.status;
}

function changeDates(round: ExamRound): IsoDate[] {
  const periods = stagesOf(round).flatMap((stage) => [...stage.registrations.map((r) => r.period), ...(stage.exam ? [stage.exam] : [])]);
  const pass = lastPassDate(round);
  const dates = [...periods.flatMap((p) => [p.start, addDays(p.end, 1)]), ...(pass ? [addDays(pass, 1)] : [])];
  return [...new Set(dates)].sort();
}

const isSameStatus = (a: RoundStatus, b: RoundStatus) => a.badge === b.badge && a.stage === b.stage && Boolean(a.extra) === Boolean(b.extra);
