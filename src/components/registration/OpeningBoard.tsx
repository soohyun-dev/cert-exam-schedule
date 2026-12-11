"use client";

import Link from "@/components/common/Link";
import { SectionHeader } from "@/components/ui/headers";
import { OPENING_LIST_DAYS, openingCountdown, openingsAround, TECHNICAL_OPENING_HOUR, type OpeningCountdown, type RegistrationOpening } from "@/lib/registration/opening";
import { useSeoulClock } from "@/lib/registration/useSeoulClock";
import { formatDday, formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import { SITE } from "@/lib/site";

const MINUTES_PER_HOUR = 60;

/** "1.12(화) 10시 (보통)" 같은 열리는 때. 국가전문자격은 시각을 몰라 날짜만 */
function openingWhen(opening: RegistrationOpening): string {
  return opening.isTechnical ? `${formatShortDate(opening.start)} ${TECHNICAL_OPENING_HOUR}시 (보통)` : formatShortDate(opening.start);
}

function countdownText(countdown: OpeningCountdown): string {
  switch (countdown.state) {
    case "days":
      return formatDday(countdown.days);
    case "today": {
      const hours = Math.floor(countdown.minutesLeft / MINUTES_PER_HOUR);
      const minutes = countdown.minutesLeft % MINUTES_PER_HOUR;
      return hours > 0 ? `${hours}시간 ${minutes}분 남음` : `${minutes}분 남음`;
    }
    case "open":
      return `접수 중 · 마감 ${formatDday(countdown.daysLeft)}`;
    case "closed":
      return "마감";
  }
}

/**
 * 접수 오픈 페이지 본문: 가장 가까운 정기 원서접수 카운트다운 + 그 뒤 열리는 접수 목록.
 * 오늘·지금 시각이 필요해 브라우저에서 그린다(페이지는 하루 한 번 빌드됨).
 */
export function OpeningBoard({ openings }: { openings: RegistrationOpening[] }) {
  const clock = useSeoulClock();
  if (!clock) return <div className="skeleton h-[420px] rounded-card" aria-hidden />;

  const around = openingsAround(openings, clock.date, OPENING_LIST_DAYS);
  const upcoming = around.filter((opening) => opening.start >= clock.date);
  const hero = upcoming[0] ?? around[0];
  if (!hero) {
    return (
      <p className="rounded-card bg-white p-6 text-sm text-sub">
        앞으로 {OPENING_LIST_DAYS}일 안에 열리는 정기 원서접수가 없어요. 다음 일정은 공고되면 자동으로 들어와요.
      </p>
    );
  }
  const countdown = openingCountdown(hero, clock);
  const rest = upcoming.filter((opening) => opening.key !== hero.key);

  return (
    <div className="space-y-10">
      <section className="space-y-4 rounded-card bg-white p-6" aria-labelledby="opening-hero">
        <p className="text-sm text-sub">
          다음 원서접수 · {hero.kind}
        </p>
        <h2 id="opening-hero" className="text-xl font-bold tracking-tight">
          {hero.title}
        </h2>
        <p className="num text-4xl font-extrabold text-brand-strong" aria-live="polite">
          {countdownText(countdown)}
        </p>
        <p className="text-sm">
          {openingWhen(hero)} 열림 · {formatShortPeriod({ start: hero.start, end: hero.end })}
        </p>
        {hero.isTechnical && <p className="text-xs text-sub">시각은 큐넷 공고 기준 보통 첫날 {TECHNICAL_OPENING_HOUR}시예요. 정확한 시각은 회차 공고를 확인하세요.</p>}
        <ExampleLinks opening={hero} />
        <a href={SITE.qnetUrl} target="_blank" rel="noopener" className="press block rounded-full bg-brand py-3 text-center text-sm font-bold text-white hover:bg-brand-strong">
          큐넷 원서접수 바로가기 ↗
        </a>
      </section>

      {rest.length > 0 && (
        <section className="space-y-4" aria-labelledby="opening-list">
          <SectionHeader id="opening-list" title="그다음 열리는 원서접수" description={`${OPENING_LIST_DAYS}일 안, 정기 회차만(추가·빈자리 접수 제외)`} />
          <ul className="divide-y divide-line rounded-card bg-white">
            {rest.map((opening) => (
              <li key={opening.key} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-semibold">{opening.title}</p>
                  <p className="text-sm text-sub">
                    {opening.kind} · {openingWhen(opening)}
                  </p>
                </div>
                <span className="num shrink-0 rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand-strong">{countdownText(openingCountdown(opening, clock))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ExampleLinks({ opening }: { opening: RegistrationOpening }) {
  if (opening.examples.length === 0) return null;
  const others = opening.qualificationCount - opening.examples.length;
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      {opening.examples.map((example) => (
        <Link key={example.slug} href={`/exam/${example.slug}`} className="press rounded-full bg-canvas px-3 py-1 font-semibold hover:bg-line">
          {example.name}
        </Link>
      ))}
      {others > 0 && <span className="text-sub">외 {others}개 종목</span>}
    </p>
  );
}
