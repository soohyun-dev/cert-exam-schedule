/** 즐겨찾기한 종목. 이름도 함께 저장해 목록을 그릴 때 데이터를 따로 받지 않는다 */
export interface FavoriteItem {
  slug: string;
  name: string;
}

/** 너무 많으면 '내 종목'이 의미가 없어지고 저장소도 커지므로 상한을 둔다 */
export const MAX_FAVORITES = 20;

function isFavoriteItem(value: unknown): value is FavoriteItem {
  if (typeof value !== "object" || value === null) return false;
  const { slug, name } = value as Record<string, unknown>;
  return typeof slug === "string" && slug.length > 0 && typeof name === "string" && name.length > 0;
}

/** 저장된 문자열을 읽는다. 손상되었거나 형식이 다르면 버리고 빈 목록 (사이트가 깨지지 않게) */
export function parseFavorites(raw: string | null): FavoriteItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter(isFavoriteItem).filter((item) => !seen.has(item.slug) && seen.add(item.slug)).slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

export function hasFavorite(favorites: FavoriteItem[], slug: string): boolean {
  return favorites.some((item) => item.slug === slug);
}

/** 있으면 빼고, 없으면 맨 앞에 넣는다(최근에 추가한 것이 위). 상한을 넘으면 가장 오래된 것부터 밀려남 */
export function toggleFavorite(favorites: FavoriteItem[], item: FavoriteItem): FavoriteItem[] {
  if (hasFavorite(favorites, item.slug)) return favorites.filter((f) => f.slug !== item.slug);
  return [{ slug: item.slug, name: item.name }, ...favorites].slice(0, MAX_FAVORITES);
}
