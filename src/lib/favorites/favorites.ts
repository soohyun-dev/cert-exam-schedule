import { hasSaved, parseSavedList, type SavedItem } from "../utils/savedList";

/** 즐겨찾기한 종목 */
export type FavoriteItem = SavedItem;

/** 너무 많으면 '내 종목'이 의미가 없어지고 저장소도 커지므로 상한을 둔다 */
export const MAX_FAVORITES = 20;

/** 저장된 문자열을 읽는다. 손상되었거나 형식이 다르면 버리고 빈 목록 (사이트가 깨지지 않게) */
export function parseFavorites(raw: string | null): FavoriteItem[] {
  return parseSavedList(raw, MAX_FAVORITES);
}

export const hasFavorite = hasSaved;

/** 있으면 빼고, 없으면 맨 앞에 넣는다(최근에 추가한 것이 위). 상한을 넘으면 가장 오래된 것부터 밀려남 */
export function toggleFavorite(favorites: FavoriteItem[], item: FavoriteItem): FavoriteItem[] {
  if (hasFavorite(favorites, item.slug)) return favorites.filter((f) => f.slug !== item.slug);
  return [{ slug: item.slug, name: item.name }, ...favorites].slice(0, MAX_FAVORITES);
}
