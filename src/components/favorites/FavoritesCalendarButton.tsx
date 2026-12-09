"use client";

import type { FavoriteItem } from "@/lib/favorites/favorites";
import {
  buildFavoritesIcs,
  FAVORITES_CALENDAR_FILE,
} from "@/lib/favorites/favoritesCalendar";
import type { FavoriteScheduleLookup } from "@/lib/favorites/useFavoriteSchedules";

/** 내 종목 일정을 .ics 하나로 받는다 (브라우저에서 만들어 서버를 거치지 않음) */
export function FavoritesCalendarButton({
  favorites,
  lookup,
}: {
  favorites: FavoriteItem[];
  lookup: FavoriteScheduleLookup;
}) {
  const download = () => {
    const ics = buildFavoritesIcs(
      favorites,
      lookup,
      window.location.origin,
      new Date().toISOString(),
    );
    const url = URL.createObjectURL(
      new Blob([ics], { type: "text/calendar;charset=utf-8" }),
    );
    const link = Object.assign(document.createElement("a"), {
      href: url,
      download: FAVORITES_CALENDAR_FILE,
    });
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      type="button"
      onClick={download}
      className="rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-brand-strong shadow-[0_0_0_1px_var(--color-line)] hover:bg-brand-soft"
    >
      내 종목 캘린더 받기
    </button>
  );
}
