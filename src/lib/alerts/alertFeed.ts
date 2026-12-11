import { alarmDateOf, type CalendarEvent } from "../calendar/events";
import type { IsoDate } from "../data/types";

/*
 * 앱 알림용 종목별 알림 목록(/api/alerts/[slug]). 캘린더 피드의 알림과 같은 규칙·문구를 쓴다
 * (접수 시작 전날·마감 당일, 시험 전날, 발표 당일). 서비스 워커는 "오늘 울릴 것"만 고르면 되게 날짜를 미리 계산해 둔다.
 */
export interface AlertItem {
  /** 같은 알림을 두 번 띄우지 않기 위한 고정 키 */
  key: string;
  /** 알림이 울리는 날(서울) */
  date: IsoDate;
  /** 회차 키. 예: "2026-1" (회차 하나만 받는 구독에 씀) */
  roundKey: string;
  message: string;
}

/** from(빌드 날) 하루 전부터의 알림만 (지난 알림은 받을 일이 없음, 늦게 깨어난 하루치는 남김) */
export function alertItemsOf(events: CalendarEvent[], from: IsoDate): AlertItem[] {
  return events
    .flatMap((event) =>
      event.alarms.map((alarm) => ({
        key: `${event.uid}:${alarm.related}`,
        date: alarmDateOf(event, alarm),
        roundKey: event.roundKey,
        message: alarm.message,
      })),
    )
    .filter((item) => item.date >= from)
    .sort((a, b) => a.date.localeCompare(b.date));
}
