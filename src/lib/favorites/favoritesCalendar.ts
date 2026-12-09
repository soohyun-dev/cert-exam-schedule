import { toCalendarEvents, type CalendarEvent } from "../calendar/events";
import { buildIcs } from "../calendar/ics";
import type { FavoriteItem } from "./favorites";
import type { FavoriteScheduleLookup } from "./useFavoriteSchedules";

export const FAVORITES_CALENDAR_FILE = "내-종목-시험일정.ics";

/**
 * 즐겨찾기한 종목들의 일정을 한 캘린더로. 일정 ID는 종목별 구독 피드와 같아서
 * 둘 다 넣어도 캘린더 앱이 같은 일정으로 본다.
 */
export function favoritesCalendarEvents(favorites: FavoriteItem[], lookup: FavoriteScheduleLookup, siteUrl: string): CalendarEvent[] {
  return favorites.flatMap((item) => {
    const jmCd = lookup.jmCdOf(item.slug);
    if (!jmCd) return [];
    return toCalendarEvents({ jmCd, name: item.name }, lookup.roundsOf(item.slug), {
      pageUrl: `${siteUrl}/exam/${encodeURIComponent(item.slug)}`,
    });
  });
}

export function buildFavoritesIcs(favorites: FavoriteItem[], lookup: FavoriteScheduleLookup, siteUrl: string, generatedAt: string): string {
  return buildIcs(favoritesCalendarEvents(favorites, lookup, siteUrl), {
    name: "내 종목 시험일정",
    description: `${favorites.map((f) => f.name).join(", ")} 원서접수·시험일·합격발표 (큐넷 공고 기준, 참고용)`,
    generatedAt,
  });
}
