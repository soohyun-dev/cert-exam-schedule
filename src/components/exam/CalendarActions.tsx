import { CopyButton } from "@/components/common/CopyButton";
import { formatShortDate } from "@/lib/schedule/date";
import type { CalendarEvent } from "@/lib/calendar/events";
import { googleCalendarUrl } from "@/lib/calendar/google";
import { calendarFileName } from "@/lib/calendar/ics";
import type { IsoDate } from "@/lib/data/types";

/** '구글 캘린더에 하나씩 추가'에 보여줄 최대 일정 수 */
const MAX_GOOGLE_EVENTS = 12;

interface CalendarActionsProps {
  qualificationName: string;
  events: CalendarEvent[];
  /** 사이트 기준 경로 (다운로드) */
  feedPath: string;
  /** 절대 URL (구독) */
  feedUrl: string;
  /** 페이지 생성일. 지난 일정은 '하나씩 추가' 목록에서 뺀다 */
  renderedOn: IsoDate;
}

const BUTTON =
  "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors";

export function CalendarActions({ qualificationName, events, feedPath, feedUrl, renderedOn }: CalendarActionsProps) {
  const webcalUrl = feedUrl.replace(/^https?:\/\//, "webcal://");
  const upcoming = events.filter((e) => e.end >= renderedOn).slice(0, MAX_GOOGLE_EVENTS);

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800" aria-labelledby="calendar-actions">
      <h2 id="calendar-actions" className="text-lg font-bold">
        캘린더에 추가
      </h2>

      <div className="flex flex-wrap gap-2">
        <a href={webcalUrl} className={`${BUTTON} bg-emerald-700 text-white hover:bg-emerald-800`}>
          캘린더 구독
        </a>
        <a
          href={feedPath}
          download={calendarFileName(qualificationName)}
          className={`${BUTTON} border border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800`}
        >
          .ics 파일 받기
        </a>
      </div>

      <div className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
        <p>
          <strong className="text-zinc-900 dark:text-zinc-100">구독</strong>하면 일정이 바뀔 때 캘린더에 자동으로
          반영됩니다. 아이폰·맥은 &lsquo;캘린더 구독&rsquo;을 누르면 바로 추가되고, 구글 캘린더는 아래 주소를 복사해{" "}
          <em className="not-italic">설정 → 캘린더 추가 → URL로 추가</em>에 붙여넣으세요.
        </p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg bg-zinc-100 px-3 py-1.5 text-xs dark:bg-zinc-900">{feedUrl}</code>
          <CopyButton text={feedUrl} />
        </div>
      </div>

      {upcoming.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-medium">구글 캘린더에 하나씩 추가</summary>
          <ul className="mt-3 divide-y divide-zinc-100 text-sm dark:divide-zinc-900">
            {upcoming.map((event) => (
              <li key={event.uid} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate">{event.title.replace(`[${qualificationName}] `, "")}</span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatShortDate(event.start)}
                    {event.end !== event.start && ` ~ ${formatShortDate(event.end)}`}
                  </span>
                </span>
                <a
                  href={googleCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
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
