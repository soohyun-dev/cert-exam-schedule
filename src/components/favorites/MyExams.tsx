"use client";

import Link from "@/components/common/Link";
import { SectionHeader } from "@/components/ui/headers";
import type { IsoDate } from "@/lib/data/types";
import type { FavoriteItem } from "@/lib/favorites/favorites";
import {
  useFavoriteSchedules,
  type FavoriteSchedules,
} from "@/lib/favorites/useFavoriteSchedules";
import { useFavorites } from "@/lib/favorites/useFavorites";
import { formatDday, formatShortDate } from "@/lib/schedule/date";
import { getNextEvent } from "@/lib/schedule/status";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { AlertSubscriptionList } from "./AlertSubscriptionList";
import { FavoritesCalendarButton } from "./FavoritesCalendarButton";
import { StarIcon } from "./StarIcon";
import { STARTER_FAVORITES } from "@/lib/favorites/starters";

const CARD = "rounded-card bg-white p-5";
const GRID = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

/** 메인 '내 종목': 즐겨찾기한 종목마다 다음 일정과 D-day. 없으면 사용법 안내 */
export function MyExams({ today }: { today: IsoDate }) {
  const { favorites, isReady } = useFavorites();
  const schedules = useFavoriteSchedules(favorites.length > 0);
  if (!isReady) return null;

  return (
    <section
      id="my-exams"
      className="scroll-mt-20 space-y-4"
      aria-labelledby="my-exams-title"
    >
      <SectionHeader
        id="my-exams-title"
        title={
          <>
            내 종목{" "}
            {favorites.length > 0 && (
              <span className="text-brand-strong">{favorites.length}</span>
            )}
          </>
        }
        description="즐겨찾기한 종목의 다음 일정입니다. 이 브라우저에만 저장됩니다."
        action={
          favorites.length > 0 && schedules.state === "ready" ? (
            <div className="flex flex-wrap gap-2">
              <Link
                href="/my/plan"
                className="rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
              >
                계획표 인쇄·PDF
              </Link>
              <FavoritesCalendarButton
                favorites={favorites}
                lookup={schedules}
              />
            </div>
          ) : null
        }
      />
      {favorites.length === 0 ? (
        <EmptyHint />
      ) : (
        <ul className={GRID}>
          {favorites.map((item) => (
            <FavoriteCard
              key={item.slug}
              item={item}
              today={today}
              schedules={schedules}
            />
          ))}
        </ul>
      )}
      <AlertSubscriptionList />
      <Link
        href="/my/certificates"
        className="inline-block text-sm font-semibold text-brand-strong hover:underline"
      >
        딴 자격증 기록하고 다음 단계 보기 →
      </Link>
      {favorites.length > 0 && <InstallPrompt />}
    </section>
  );
}

function EmptyHint() {
  const { toggle } = useFavorites();
  return (
    <div className={`${CARD} space-y-4`}>
      <div className="flex items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-strong">
          <StarIcon isFilled={false} className="h-6 w-6" />
        </span>
        <p className="text-sm text-sub">
          종목 페이지에서{" "}
          <strong className="font-semibold text-ink">☆ 즐겨찾기</strong>를
          누르면 여기에서 다음 일정과 D-day를 바로 볼 수 있어요.
        </p>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold">많이 보는 종목 바로 담기</p>
        <ul className="flex flex-wrap gap-2">
          {STARTER_FAVORITES.map((item) => (
            <li key={item.slug}>
              <button
                type="button"
                onClick={() => toggle(item)}
                aria-label={`${item.name} 즐겨찾기`}
                className="flex items-center gap-1 rounded-full bg-canvas px-3 py-1.5 text-sm font-semibold hover:bg-brand-soft hover:text-brand-strong"
              >
                <StarIcon isFilled={false} className="h-4 w-4" />
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Link
        href="/finder"
        className="inline-block text-sm font-semibold text-brand-strong hover:underline"
      >
        어떤 종목·회차가 맞을지 모르겠다면 내 시험 일정 찾기 →
      </Link>
    </div>
  );
}

function FavoriteCard({
  item,
  today,
  schedules,
}: {
  item: FavoriteItem;
  today: IsoDate;
  schedules: FavoriteSchedules;
}) {
  const { toggle } = useFavorites();
  return (
    <li className={`${CARD} relative flex h-[132px] flex-col`}>
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/exam/${item.slug}`}
          className="truncate text-[17px] font-bold after:absolute after:inset-0 hover:text-brand-strong"
        >
          {item.name}
        </Link>
        <button
          type="button"
          onClick={() => toggle(item)}
          className="relative z-10 -m-1.5 rounded-full p-1.5 text-brand-bright hover:bg-canvas"
          aria-label={`${item.name} 즐겨찾기 해제`}
        >
          <StarIcon isFilled className="h-5 w-5" />
        </button>
      </div>
      <NextEventLine slug={item.slug} today={today} schedules={schedules} />
    </li>
  );
}

function NextEventLine({
  slug,
  today,
  schedules,
}: {
  slug: string;
  today: IsoDate;
  schedules: FavoriteSchedules;
}) {
  if (schedules.state === "loading") {
    return (
      <div className="mt-auto flex items-end justify-between" aria-hidden>
        <span className="skeleton h-9 w-28 rounded-lg" />
        <span className="skeleton h-8 w-14 rounded-lg" />
      </div>
    );
  }
  if (schedules.state === "error")
    return (
      <p className="mt-auto text-sm text-sub">
        일정을 불러오지 못했어요. 눌러서 확인하세요.
      </p>
    );

  const next = getNextEvent(schedules.roundsOf(slug), today);
  if (!next)
    return (
      <p className="mt-auto text-sm text-sub">
        남은 일정이 없어요. 공고되면 자동 반영돼요.
      </p>
    );
  return (
    <div className="mt-auto flex items-end justify-between gap-2">
      <p className="min-w-0">
        <span className="block truncate text-sm font-semibold">
          {next.label}
        </span>
        <span className="num block text-[13px] text-sub">
          {formatShortDate(next.date)}
        </span>
      </p>
      <span className="num text-[28px] leading-none font-bold text-brand-strong">
        {formatDday(next.days)}
      </span>
    </div>
  );
}
