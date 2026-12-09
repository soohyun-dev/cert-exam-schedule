import type { ExamRound, IsoDate, Period } from "../data/types";
import { daysBetween } from "../schedule/date";
import { getNextEvent, type UpcomingEvent } from "../schedule/status";
import { lastDateOf } from "../schedule/round";
import { registrationWindows, type RegistrationKind } from "../schedule/windows";

/** 한 번에 비교할 최대 종목 수. 표가 모바일에서도 읽히는 한계 */
export const MAX_COMPARE = 3;

export interface NextRegistration {
  kind: RegistrationKind;
  period: Period;
  /** 접수 중이면 마감까지, 예정이면 시작까지 남은 일수 */
  days: number;
  isOpen: boolean;
}

export interface CompareSummary {
  nextEvent: UpcomingEvent | null;
  nextRegistration: NextRegistration | null;
  /** 오늘 이후에 일정이 남은 회차 수 */
  remainingRounds: number;
}

/** 비교표에 넣을 일정 요약 (오늘 기준) */
export function compareSummary(rounds: ExamRound[], today: IsoDate): CompareSummary {
  return {
    nextEvent: getNextEvent(rounds, today),
    nextRegistration: nextRegistrationOf(rounds, today),
    remainingRounds: rounds.filter((round) => (lastDateOf(round) ?? "") >= today).length,
  };
}

function nextRegistrationOf(rounds: ExamRound[], today: IsoDate): NextRegistration | null {
  const candidate = rounds
    .flatMap(registrationWindows)
    .filter((window) => window.period.end >= today)
    .sort((a, b) => a.period.start.localeCompare(b.period.start))[0];
  if (!candidate) return null;
  const isOpen = candidate.period.start <= today;
  return {
    kind: candidate.kind,
    period: candidate.period,
    isOpen,
    days: daysBetween(today, isOpen ? candidate.period.end : candidate.period.start),
  };
}

/** URL의 ?items=a,b,c → 중복 없는 slug 목록 (최대 MAX_COMPARE개, 아는 종목만) */
export function parseCompareItems(raw: string | null, isKnown: (slug: string) => boolean): string[] {
  if (!raw) return [];
  const slugs = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && isKnown(s));
  return [...new Set(slugs)].slice(0, MAX_COMPARE);
}
