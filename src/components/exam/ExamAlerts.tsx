import { SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import { formatShortDate } from "@/lib/schedule/date";
import { roundsOfEvents, type CalendarEvent } from "@/lib/calendar/events";
import { googleCalendarUrl } from "@/lib/calendar/google";
import type { ExamRound, IsoDate } from "@/lib/data/types";
import { QuickAlert } from "./QuickAlert";
import { SubscribeOptions } from "./SubscribeOptions";

/** '구글 캘린더에 하나씩 추가'에 보여줄 최대 일정 수 */
const MAX_GOOGLE_EVENTS = 12;

/** 모바일 행동 바의 "알림 받기"가 내려오는 자리 */
export const EXAM_ALERT_ID = "alerts";

interface ExamAlertsProps {
  slug: string;
  qualificationName: string;
  rounds: ExamRound[];
  events: CalendarEvent[];
  /** 페이지 생성일. 지난 일정은 '하나씩 추가' 목록에서 뺀다 */
  renderedOn: IsoDate;
}

/**
 * 알림과 캘린더를 한 카드에: 맨 위는 기기에 맞는 한 번 누르기 알림(대부분 이걸로 끝),
 * 회차·시험을 직접 골라 구독하거나 주소를 복사하는 기능은 아래에 접어 둔다(같은 구독 버튼이 두 번 보이지 않게).
 */
export function ExamAlerts({ slug, qualificationName, rounds, events, renderedOn }: ExamAlertsProps) {
  const upcoming = events.filter((e) => e.end >= renderedOn).slice(0, MAX_GOOGLE_EVENTS);

  return (
    <section id={EXAM_ALERT_ID} className={`space-y-4 rounded-card bg-white p-6 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="alert-heading">
      <h2 id="alert-heading" className="text-lg font-bold">
        이 시험 알림 받기
      </h2>

      <QuickAlert slug={slug} qualificationName={qualificationName} rounds={rounds} />

      <details>
        <summary className="text-sm font-medium">회차·시험 직접 골라 구독</summary>
        <div className="mt-3">
          <SubscribeOptions slug={slug} qualificationName={qualificationName} rounds={roundsOfEvents(events)} renderedOn={renderedOn} />
        </div>
      </details>

      <details>
        <summary className="text-sm font-medium">구독하는 법 · 알림</summary>
        <div className="mt-2 space-y-2 text-sm text-sub">
        <p>
          <strong className="text-ink">구독</strong>하면 일정이 바뀔 때 캘린더에 자동으로 반영됩니다. 아이폰·맥은 &lsquo;캘린더 구독&rsquo;을 누르면
          바로 추가되고, 구글 캘린더는 위 주소를 복사해 <em className="not-italic">설정 → 캘린더 추가 → URL로 추가</em>에 붙여넣으세요.
        </p>
        <p>
          🔔 <strong className="text-ink">알림 포함</strong>: 접수 시작 전날·마감 당일·시험 전날·발표 당일 오전 9시. 아이폰·맥 구독 때
          &lsquo;알림 제거&rsquo;를 끄면 알림이 오고, .ics 파일로 받으면 바로 적용됩니다. (구글 캘린더 구독은 알림을 지원하지 않아요)
        </p>
        </div>
      </details>


      {upcoming.length > 0 && (
        <details>
          <summary className="text-sm font-medium">구글 캘린더에 하나씩 추가</summary>
          <ul className="mt-3 divide-y divide-line text-sm">
            {upcoming.map((event) => (
              <li key={event.uid} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate">{event.title.replace(`[${qualificationName}] `, "")}</span>
                  <span className="text-xs text-sub">
                    {formatShortDate(event.start)}
                    {event.end !== event.start && ` ~ ${formatShortDate(event.end)}`}
                  </span>
                </span>
                <a
                  href={googleCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 font-semibold text-brand-strong hover:underline"
                >
                  + 추가
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
