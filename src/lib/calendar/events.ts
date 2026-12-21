import type { ExamRound, IsoDate, Period, Qualification } from "../data/types";
import { addDays } from "../schedule/date";
import { stagesOf } from "../schedule/stages";
import { roundLabelOf } from "./feeds";
import { roundTitleOf } from "../schedule/roundName";

/**
 * 알림. 종일 일정은 시작일 0시(서울)가 기준이라 "-PT15H"는 전날 오전 9시,
 * 종료 기준(related END)은 마지막 날 다음 날 0시라 "-PT15H"는 마지막 날 오전 9시.
 */
export interface CalendarAlarm {
  /** RFC 5545 DURATION. 예: "-PT15H" */
  trigger: string;
  related: "START" | "END";
  message: string;
}

/** 종일 일정 한 건 */
export interface CalendarEvent {
  /** 구독 피드에서 같은 일정을 갱신하기 위한 고정 ID */
  uid: string;
  title: string;
  /** 시작일 (포함) */
  start: IsoDate;
  /** 종료일 (포함) */
  end: IsoDate;
  description: string;
  alarms: CalendarAlarm[];
  /** 회차 키. 예: "2026-1" (원하는 회차만 고를 때 씀) */
  roundKey: string;
  /** 단계. 예: "필기", "실기", "1차" (단계별 구독·선택에 씀) */
  stage: string;
}

type EventKind = "registration" | "exam" | "pass";

/** 전날 오전 9시 */
const DAY_BEFORE_9AM = "-PT15H";
/** 당일 오전 9시 */
const SAME_DAY_9AM = "PT9H";

/**
 * 알림이 울리는 날(서울 날짜). 종료 기준은 마지막 날 다음 날 0시이고, 트리거는 하루 안쪽이라
 * 음수(전날 오전 9시)면 기준일 하루 전, 양수(당일 오전 9시)면 기준일.
 */
export function alarmDateOf(event: Pick<CalendarEvent, "start" | "end">, alarm: CalendarAlarm): IsoDate {
  const base = alarm.related === "END" ? addDays(event.end, 1) : event.start;
  return alarm.trigger.startsWith("-") ? addDays(base, -1) : base;
}

/** 전날 오전 9시 알림 */
function dayBefore(message: string): CalendarAlarm {
  return { trigger: DAY_BEFORE_9AM, related: "START", message };
}

/** 당일 오전 9시 알림 */
function sameDay(message: string): CalendarAlarm {
  return { trigger: SAME_DAY_9AM, related: "START", message };
}

/** UID 도메인. 사이트 주소가 바뀌어도 구독자의 일정이 중복되지 않게 고정값을 쓴다 */
const UID_DOMAIN = "cert-exam-schedule";

interface DatedEvent {
  kind: EventKind;
  uidKey: string;
  label: string;
  period: Period;
  stage: string;
}

/** 회차의 모든 일정 (접수·시험·발표). ID 조각은 stagesOf가 정한 값 */
function eventPeriods(round: ExamRound): DatedEvent[] {
  return stagesOf(round).flatMap((stage) => [
    ...stage.registrations.map((r) => ({
      kind: "registration" as const,
      uidKey: r.uidKey,
      label: r.label,
      period: r.period,
      stage: stage.label,
    })),
    ...(stage.exam
      ? [
          {
            kind: "exam" as const,
            uidKey: stage.examUidKey,
            label: stage.examLabel,
            period: stage.exam,
            stage: stage.label,
          },
        ]
      : []),
    ...(stage.pass
      ? [
          {
            kind: "pass" as const,
            uidKey: stage.passUidKey,
            label: stage.passLabel,
            period: { start: stage.pass, end: stage.pass },
            stage: stage.label,
          },
        ]
      : []),
  ]);
}

export interface EventContext {
  /** 종목 상세 페이지 절대 URL */
  pageUrl: string;
}

/** 기간의 마지막 날 일정 ID 꼬리 (시작일 일정은 예전 기간 일정 ID를 그대로 써서 구독자의 일정이 이어진다) */
const END_UID_SUFFIX = "-end";

interface DayEvent {
  uidKey: string;
  label: string;
  date: IsoDate;
  stage: string;
  alarms: CalendarAlarm[];
}

/**
 * 접수·시험 기간은 달력에 며칠짜리 막대로 깔리지 않게 시작일과 마지막 날 두 건으로 나눈다(사용자 결정 2026-12-21).
 * 하루짜리는 한 건. 알림: 접수는 시작 전날·마감 당일, 시험은 시작 전날, 발표는 당일 아침.
 */
function dayEventsOf({ kind, uidKey, label, period, stage }: DatedEvent, qualificationName: string): DayEvent[] {
  // 알림 문구엔 종목명을 넣는다(여러 종목을 구독하면 어느 시험인지 알 수 있게)
  const named = `${qualificationName} ${label}`;
  const start = { uidKey, stage, date: period.start };
  const end = { uidKey: `${uidKey}${END_UID_SUFFIX}`, stage, date: period.end };
  const isOneDay = period.start === period.end;
  switch (kind) {
    case "registration":
      return isOneDay
        ? [{ ...start, label, alarms: [dayBefore(`내일 ${named}`), sameDay(`오늘 ${named} 마감`)] }]
        : [
            { ...start, label: `${label} 시작`, alarms: [dayBefore(`내일 ${named} 시작`)] },
            { ...end, label: `${label} 마감`, alarms: [sameDay(`오늘 ${named} 마감`)] },
          ];
    case "exam":
      return isOneDay
        ? [{ ...start, label, alarms: [dayBefore(`내일 ${named}`)] }]
        : [
            { ...start, label: `${label} 시작`, alarms: [dayBefore(`내일 ${named} 시작`)] },
            { ...end, label: `${label} 마지막 날`, alarms: [] },
          ];
    case "pass":
      return [{ ...start, label, alarms: [sameDay(`오늘 ${named}`)] }];
  }
}

/** 한 종목의 회차들을 캘린더 일정으로 바꾼다 (모두 하루짜리 종일 일정) */
export function toCalendarEvents(
  qualification: Pick<Qualification, "jmCd" | "name">,
  rounds: ExamRound[],
  context: EventContext,
): CalendarEvent[] {
  return rounds.flatMap((round) =>
    eventPeriods(round)
      .flatMap((event) => dayEventsOf(event, qualification.name))
      .map(({ uidKey, label, date, stage, alarms }) => ({
        uid: `${qualification.jmCd}-${round.year}-${round.round}-${uidKey}@${UID_DOMAIN}`,
        title: `[${qualification.name}] ${roundTitleOf(round.year, round.round)} ${label}`,
        start: date,
        end: date,
        description: [
          `${qualification.name} ${roundTitleOf(round.year, round.round)} ${label}`,
          "큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각 등은 큐넷 공고를 확인하세요.",
          context.pageUrl,
        ].join("\n"),
        alarms,
        roundKey: roundKeyOf(round),
        stage,
      })),
  );
}

export function roundKeyOf(round: Pick<ExamRound, "year" | "round">): string {
  return `${round.year}-${round.round}`;
}

/** 일정에 나오는 단계들 (처음 나온 순서). 단계가 하나뿐이면 단계별 구독이 필요 없다 */
export function stagesOfEvents(events: CalendarEvent[]): string[] {
  return [...new Set(events.map((event) => event.stage))];
}

/** 원하는 일정만 고를 때 보여 줄 회차 */
export interface SelectableRound {
  key: string;
  /** 예: "2026년 제1회" */
  label: string;
  /** 그 회차에 있는 단계 */
  stages: string[];
  /** 회차의 마지막 일정 날짜. 이날이 지나면 고를 필요가 없다 */
  lastDate: IsoDate;
}

/** 일정에 나오는 모든 회차 (나온 순서) */
export function roundsOfEvents(events: CalendarEvent[]): SelectableRound[] {
  const rounds = new Map<string, SelectableRound>();
  for (const event of events) {
    const entry = rounds.get(event.roundKey) ?? { key: event.roundKey, label: roundLabelOf(event.roundKey), stages: [], lastDate: event.end };
    if (!entry.stages.includes(event.stage)) entry.stages.push(event.stage);
    if (event.end > entry.lastDate) entry.lastDate = event.end;
    rounds.set(event.roundKey, entry);
  }
  return [...rounds.values()];
}

/** 아직 끝나지 않은 회차 (지난 회차는 고를 필요가 없다) */
export function selectableRounds(rounds: SelectableRound[], today: IsoDate): SelectableRound[] {
  return rounds.filter((round) => round.lastDate >= today);
}
