import type { ExamRound, IsoDate } from "../data/types";
import { formatDday } from "./date";
import { getNextEvent } from "./status";
import { roundTitleOf } from "./roundName";

/*
 * 종목의 "다음 일정 D-day" 한 줄. 공유 미리보기(OG)·블로그 배지·공유 카드가 같이 쓴다.
 * 빌드 때 쓰는 곳(OG·배지)은 매일 새벽 배포 날짜 기준이라 하루 단위로 맞다.
 */
export interface Headline {
  /** 예: "필기 원서접수 시작" */
  label: string;
  /** 예: "D-3", "D-DAY" */
  dday: string;
  /** 예: "2027년 제1회" */
  roundTitle: string;
}

export function headlineOf(rounds: ExamRound[], today: IsoDate): Headline | null {
  const next = getNextEvent(rounds, today);
  if (!next) return null;
  return {
    label: next.label,
    dday: formatDday(next.days),
    roundTitle: roundTitleOf(next.round.year, next.round.round),
  };
}
