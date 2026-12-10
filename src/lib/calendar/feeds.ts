import type { CalendarEvent } from "./events";
import { calendarFileName } from "./ics";
import { roundTitleOf } from "../schedule/roundName";

/*
 * 캘린더 구독 피드 주소. 정적 호스팅이라 범위마다 파일을 미리 만든다:
 *   전체           /api/ics/[slug]
 *   단계만         /api/ics-stage/[slug]/[stage]        (단계가 둘 이상인 종목)
 *   회차(+단계)    /api/ics-round/[slug]/[round]/[stage] (stage는 단계 또는 "전체"). 화면에서 고르는 구독은 이것뿐
 *   전체·단계만 주소는 고를 회차가 없을 때(전체)와 이미 구독한 사람을 위해 남겨 둔다.
 * 같은 주소가 파일이자 폴더가 될 수 없어 접두어를 나눈다. 이미 구독한 주소가 깨지지 않게 기존 두 주소는 유지.
 */

/** 회차 피드에서 '모든 단계'를 뜻하는 단계 자리 값 */
export const ALL_STAGES = "전체";

/** 구독 범위. null이면 전체 */
export interface FeedScope {
  roundKey: string | null;
  stage: string | null;
}

const enc = encodeURIComponent;

export function feedPathOf(slug: string, { roundKey, stage }: FeedScope): string {
  if (roundKey) return `/api/ics-round/${enc(slug)}/${enc(roundKey)}/${enc(stage ?? ALL_STAGES)}`;
  if (stage) return `/api/ics-stage/${enc(slug)}/${enc(stage)}`;
  return `/api/ics/${enc(slug)}`;
}

/** 회차 키("2026-1") → "2026년 제1회" */
export function roundLabelOf(roundKey: string): string {
  const [year, round] = roundKey.split("-");
  return roundTitleOf(year, round);
}

function scopeParts({ roundKey, stage }: FeedScope): string[] {
  return [roundKey ? roundLabelOf(roundKey) : null, stage].filter((part): part is string => part !== null);
}

/** 예: "전기기사-2026년 제2회-실기-시험일정.ics" */
export function feedFileNameOf(name: string, scope: FeedScope): string {
  return calendarFileName([name, ...scopeParts(scope)].join("-"));
}

/** 캘린더 앱에 보이는 이름. 예: "전기기사 2026년 제2회 실기 일정" */
export function feedCalendarNameOf(name: string, scope: FeedScope): string {
  const parts = scopeParts(scope);
  return parts.length === 0 ? `${name} 시험일정` : `${name} ${parts.join(" ")} 일정`;
}

export function eventsInScope(events: CalendarEvent[], { roundKey, stage }: FeedScope): CalendarEvent[] {
  return events.filter((event) => (roundKey === null || event.roundKey === roundKey) && (stage === null || event.stage === stage));
}

/**
 * 만들 회차 피드: 종목의 모든 회차(이미 끝난 회차도: 구독한 주소가 깨지지 않게).
 * 회차 안에 단계가 둘 이상이면 단계별 + 전체, 하나면 전체만.
 */
export function roundFeedScopes(events: CalendarEvent[]): { roundKey: string; stage: string }[] {
  const stagesByRound = new Map<string, Set<string>>();
  for (const event of events) {
    const stages = stagesByRound.get(event.roundKey) ?? new Set<string>();
    stages.add(event.stage);
    stagesByRound.set(event.roundKey, stages);
  }
  return [...stagesByRound].flatMap(([roundKey, stages]) => [
    { roundKey, stage: ALL_STAGES },
    ...(stages.size > 1 ? [...stages].map((stage) => ({ roundKey, stage })) : []),
  ]);
}
