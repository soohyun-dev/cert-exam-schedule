import type { ExamRound, IsoDate, Period, Qualification } from "../data/types";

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
}

/** UID 도메인. 사이트 주소가 바뀌어도 구독자의 일정이 중복되지 않게 고정값을 쓴다 */
const UID_DOMAIN = "cert-exam-schedule";

type EventKind =
  | "written-reg"
  | "written-reg-extra"
  | "written-exam"
  | "written-pass"
  | "practical-reg"
  | "practical-exam"
  | "final-pass";

const EVENT_LABELS: Record<EventKind, string> = {
  "written-reg": "필기 원서접수",
  "written-reg-extra": "필기 추가접수",
  "written-exam": "필기시험",
  "written-pass": "필기 합격발표",
  "practical-reg": "실기 원서접수",
  "practical-exam": "실기시험",
  "final-pass": "최종 합격발표",
};

function eventPeriods(round: ExamRound): [EventKind, Period | null][] {
  const day = (date: IsoDate | null): Period | null => (date ? { start: date, end: date } : null);
  return [
    ["written-reg", round.writtenReg],
    ["written-reg-extra", round.writtenRegExtra],
    ["written-exam", round.writtenExam],
    ["written-pass", day(round.writtenPass)],
    ["practical-reg", round.practicalReg],
    ["practical-exam", round.practicalExam],
    ["final-pass", day(round.finalPass)],
  ];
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
    eventPeriods(round)
      .filter((entry): entry is [EventKind, Period] => entry[1] !== null)
      .map(([kind, period]) => ({
        uid: `${qualification.jmCd}-${round.year}-${round.round}-${kind}@${UID_DOMAIN}`,
        title: `[${qualification.name}] ${round.year}년 제${round.round}회 ${EVENT_LABELS[kind]}`,
        start: period.start,
        end: period.end,
        description: [
          `${qualification.name} ${round.year}년 제${round.round}회 ${EVENT_LABELS[kind]}`,
          "큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각 등은 큐넷 공고를 확인하세요.",
          context.pageUrl,
        ].join("\n"),
      })),
  );
}
