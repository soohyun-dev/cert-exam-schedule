import type { PassAnnouncement } from "@/lib/schedule/home";
import { SITE } from "@/lib/site";
import { roundNameOf } from "@/lib/schedule/roundName";

/** 한 번에 보여 줄 발표 수. 넘으면 "외 N건" */
const MAX_ITEMS = 3;

/**
 * 합격발표 당일 홈 맨 위 배너. 발표일은 방문이 가장 몰리는 날이라 확인할 곳(큐넷)으로 바로 보낸다.
 * 빌드 날짜로 서버에서 먼저 그려(매일 배포) 화면이 밀리지 않게 하고, 브라우저 날짜가 다르면 다시 계산한다.
 */
export function PassBanner({ announcements }: { announcements: PassAnnouncement[] }) {
  if (announcements.length === 0) return null;
  const shown = announcements.slice(0, MAX_ITEMS);
  const rest = announcements.length - shown.length;

  return (
    <section
      aria-label="오늘 합격발표"
      className="flex flex-col gap-3 rounded-card bg-brand-soft p-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-brand-strong">오늘 합격발표 {announcements.length}건</p>
        {/* 모바일에서도 한 건이 한 줄: 오늘 발표라 연도는 빼고, 넘치면 말줄임 */}
        <ul className="mt-1.5 space-y-1 text-[15px] font-semibold">
          {shown.map(({ group, label }) => (
            <li key={`${group.key}-${label}`} className="truncate">
              {group.label} {roundNameOf(group.round.round)} <span className="text-sub">{label}</span>
            </li>
          ))}
        </ul>
        {rest > 0 && <p className="mt-1 text-sm text-sub">외 {rest}건</p>}
      </div>
      <a
        href={SITE.qnetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="press shrink-0 rounded-full bg-brand px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-brand-strong"
      >
        큐넷에서 확인 ↗
      </a>
    </section>
  );
}
