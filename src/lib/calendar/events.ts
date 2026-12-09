import type { ExamRound, IsoDate, Period, Qualification } from "../data/types";
import { stagesOf } from "../schedule/stages";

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
}

type EventKind = "registration" | "exam" | "pass";

/** 전날 오전 9시 */
const DAY_BEFORE_9AM = "-PT15H";
/** 당일 오전 9시 */
const SAME_DAY_9AM = "PT9H";

/** 접수는 시작 전날·마감 당일, 시험은 전날, 발표는 당일 아침에 알린다 */
function alarmsOf(kind: EventKind, label: string): CalendarAlarm[] {
  switch (kind) {
    case "registration":
      return [
        { trigger: DAY_BEFORE_9AM, related: "START", message: `내일 ${label} 시작` },
        { trigger: DAY_BEFORE_9AM, related: "END", message: `오늘 ${label} 마감` },
      ];
    case "exam":
      return [{ trigger: DAY_BEFORE_9AM, related: "START", message: `내일 ${label}` }];
    case "pass":
      return [{ trigger: SAME_DAY_9AM, related: "START", message: `오늘 ${label}` }];
  }
}

/** UID 도메인. 사이트 주소가 바뀌어도 구독자의 일정이 중복되지 않게 고정값을 쓴다 */
const UID_DOMAIN = "cert-exam-schedule";

interface DatedEvent {
  kind: EventKind;
  uidKey: string;
  label: string;
  period: Period;
}

/** 회차의 모든 일정 (접수·시험·발표). ID 조각은 stagesOf가 정한 값 */
function eventPeriods(round: ExamRound): DatedEvent[] {
  return stagesOf(round).flatMap((stage) => [
    ...stage.registrations.map((r) => ({
      kind: "registration" as const,
      uidKey: r.uidKey,
      label: r.label,
      period: r.period,
    })),
    ...(stage.exam
      ? [
          {
            kind: "exam" as const,
            uidKey: stage.examUidKey,
            label: stage.examLabel,
            period: stage.exam,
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
          },
        ]
      : []),
  ]);
}

export interface EventContext {
  /** 종목 상세 페이지 절대 URL */
  pageUrl: string;
}

/** 한 종목의 회차들을 캘린더 일정으로 바꾼다 */
export function toCalendarEvents(
  qualification: Pick<Qualification, "jmCd" | "name">,
  rounds: ExamRound[],
  context: EventContext,
): CalendarEvent[] {
  return rounds.flatMap((round) =>
    eventPeriods(round).map(({ kind, uidKey, label, period }) => ({
      uid: `${qualification.jmCd}-${round.year}-${round.round}-${uidKey}@${UID_DOMAIN}`,
      title: `[${qualification.name}] ${round.year}년 제${round.round}회 ${label}`,
      start: period.start,
      end: period.end,
      description: [
        `${qualification.name} ${round.year}년 제${round.round}회 ${label}`,
        "큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각 등은 큐넷 공고를 확인하세요.",
        context.pageUrl,
      ].join("\n"),
      alarms: alarmsOf(kind, `${qualification.name} ${label}`),
    })),
  );
}
