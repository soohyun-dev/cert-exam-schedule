import { formatShortDate } from "@/lib/schedule/date";
import { roundsOfEvents, selectableRounds, type CalendarEvent } from "@/lib/calendar/events";
import { feedPathOf } from "@/lib/calendar/feeds";
import { googleCalendarUrl } from "@/lib/calendar/google";
import type { IsoDate } from "@/lib/data/types";
import { CustomIcsDownload } from "./CustomIcsDownload";
import { SubscribeOptions } from "./SubscribeOptions";

/** '구글 캘린더에 하나씩 추가'에 보여줄 최대 일정 수 */
const MAX_GOOGLE_EVENTS = 12;

interface CalendarActionsProps {
  slug: string;
  qualificationName: string;
  events: CalendarEvent[];
  /** 일정에 나오는 단계 (구독 범위·원하는 일정만 받기) */
  stages: string[];
  /** 페이지 생성일. 지난 일정은 '하나씩 추가' 목록에서 뺀다 */
  renderedOn: IsoDate;
}

export function CalendarActions({ slug, qualificationName, events, stages, renderedOn }: CalendarActionsProps) {
  const upcoming = events.filter((e) => e.end >= renderedOn).slice(0, MAX_GOOGLE_EVENTS);
  const allRounds = roundsOfEvents(events);
  const rounds = selectableRounds(allRounds, renderedOn);

  return (
    <section className="space-y-4 rounded-card bg-white p-6" aria-labelledby="calendar-actions">
      <h2 id="calendar-actions" className="text-lg font-bold">
        캘린더에 추가
      </h2>

      <SubscribeOptions slug={slug} qualificationName={qualificationName} rounds={allRounds} stages={stages} renderedOn={renderedOn} />

      <div className="space-y-2 text-sm text-sub">
        <p>
          <strong className="text-ink">구독</strong>하면 일정이 바뀔 때 캘린더에 자동으로 반영됩니다. 아이폰·맥은 &lsquo;캘린더 구독&rsquo;을 누르면
          바로 추가되고, 구글 캘린더는 위 주소를 복사해 <em className="not-italic">설정 → 캘린더 추가 → URL로 추가</em>에 붙여넣으세요.
        </p>
        <p>
          🔔 <strong className="text-ink">알림 포함</strong>: 접수 시작 전날·마감 당일·시험 전날·발표 당일 오전 9시. 아이폰·맥 구독 때
          &lsquo;알림 제거&rsquo;를 끄면 알림이 오고, .ics 파일로 받으면 바로 적용됩니다. (구글 캘린더 구독은 알림을 지원하지 않아요)
        </p>
      </div>

      {rounds.length > 0 && (
        <details>
          <summary className="text-sm font-medium">여러 회차를 골라 파일로 받기</summary>
          <CustomIcsDownload qualificationName={qualificationName} rounds={rounds} stages={stages} feedPath={feedPathOf(slug, { roundKey: null, stage: null })} />
        </details>
      )}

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
