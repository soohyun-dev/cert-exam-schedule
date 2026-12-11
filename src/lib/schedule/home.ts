import type { IsoDate } from "../data/types";
import { addDays, daysBetween, endOfWeek, monthRangeOf } from "./date";
import type { RoundGroup } from "./roundGroups";
import { stagesOf } from "./stages";
import { examWindows, registrationWindows, type ExamKind, type RegistrationKind, type ScheduleWindow } from "./windows";

export interface GroupWindow<K extends string> {
  group: RoundGroup;
  window: ScheduleWindow<K>;
  /** 기준 날짜까지 남은 일수 (접수 중: 마감까지, 예정: 시작까지) */
  days: number;
}

/** "다가오는 접수"로 보여줄 기간 */
export const UPCOMING_REGISTRATION_DAYS = 30;

/** 지금 원서접수 중인 회차. 마감이 가까운 순 */
export function openRegistrations(groups: RoundGroup[], today: IsoDate): GroupWindow<RegistrationKind>[] {
  return groups
    .flatMap((group) => registrationWindows(group.round).map((window) => ({ group, window })))
    .filter(({ window }) => window.period.start <= today && today <= window.period.end)
    .map((item) => ({ ...item, days: daysBetween(today, item.window.period.end) }))
    .sort((a, b) => a.days - b.days);
}

/** 내일부터 N일 안에 접수가 시작되는 회차. 시작이 가까운 순 */
export function upcomingRegistrations(
  groups: RoundGroup[],
  today: IsoDate,
  withinDays = UPCOMING_REGISTRATION_DAYS,
): GroupWindow<RegistrationKind>[] {
  const until = addDays(today, withinDays);
  return groups
    .flatMap((group) => registrationWindows(group.round).map((window) => ({ group, window })))
    .filter(({ window }) => today < window.period.start && window.period.start <= until)
    .map((item) => ({ ...item, days: daysBetween(today, item.window.period.start) }))
    .sort((a, b) => a.days - b.days);
}

export type ExamState = "ongoing" | "upcoming" | "ended";

/** 오늘 기준 시험 상태. 시작·종료일 포함 */
export function examStateOf(period: { start: IsoDate; end: IsoDate }, today: IsoDate): ExamState {
  if (period.end < today) return "ended";
  return period.start <= today ? "ongoing" : "upcoming";
}

/** 이번 달 시험을 진행 중 / 예정 / 끝남으로 나눈다 (순서는 유지) */
export function splitExamsByState(items: GroupWindow<ExamKind>[], today: IsoDate): Record<ExamState, GroupWindow<ExamKind>[]> {
  const result: Record<ExamState, GroupWindow<ExamKind>[]> = { ongoing: [], upcoming: [], ended: [] };
  for (const item of items) result[examStateOf(item.window.period, today)].push(item);
  return result;
}

/** 지금 접수 중인 회차를 이번 주(일요일까지) 마감과 그 뒤 마감으로 나눈다. 마감을 놓치는 게 가장 흔한 실수라 따로 보여 준다 */
export function splitOpenByWeek<T extends { window: { period: { end: IsoDate } } }>(items: T[], today: IsoDate): { thisWeek: T[]; later: T[] } {
  const weekEnd = endOfWeek(today);
  return {
    thisWeek: items.filter((item) => item.window.period.end <= weekEnd),
    later: items.filter((item) => item.window.period.end > weekEnd),
  };
}

/** 이번 달에 시험 기간이 걸친 회차. 진행 중·예정을 시작순으로 먼저, 끝난 시험은 뒤에 */
export function examsThisMonth(groups: RoundGroup[], today: IsoDate): GroupWindow<ExamKind>[] {
  const month = monthRangeOf(today);
  const isOver = (item: GroupWindow<ExamKind>) => item.window.period.end < today;
  return groups
    .flatMap((group) => examWindows(group.round).map((window) => ({ group, window })))
    .filter(({ window }) => window.period.start <= month.end && window.period.end >= month.start)
    .map((item) => ({ ...item, days: daysBetween(today, item.window.period.start) }))
    .sort((a, b) => Number(isOver(a)) - Number(isOver(b)) || a.window.period.start.localeCompare(b.window.period.start));
}

/** 오늘 있는 합격발표 하나 */
export interface PassAnnouncement {
  group: RoundGroup;
  /** 예: "필기 합격발표", "최종 합격발표" */
  label: string;
}

/** 오늘 합격발표가 있는 회차들. 발표일은 방문이 가장 몰리는 날이라 홈 맨 위에 알린다 */
export function passAnnouncementsOn(groups: RoundGroup[], today: IsoDate): PassAnnouncement[] {
  return groups.flatMap((group) =>
    stagesOf(group.round)
      .filter((stage) => stage.pass === today)
      .map((stage) => ({ group, label: stage.passLabel })),
  );
}

