/*
 * 브라우저 저장소(localStorage)에 두는 종목 목록의 순수 규칙. 즐겨찾기(내 종목)와 비교함이 같이 쓴다.
 * 이름도 함께 저장해 목록을 그릴 때 데이터를 따로 받지 않는다.
 */
export interface SavedItem {
  slug: string;
  name: string;
}

function isSavedItem(value: unknown): value is SavedItem {
  if (typeof value !== "object" || value === null) return false;
  const { slug, name } = value as Record<string, unknown>;
  return typeof slug === "string" && slug.length > 0 && typeof name === "string" && name.length > 0;
}

/** 저장된 문자열을 읽는다. 손상되었거나 형식이 다르면 버리고 빈 목록 (사이트가 깨지지 않게) */
export function parseSavedList(raw: string | null, max: number): SavedItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter(isSavedItem)
      .filter((item) => !seen.has(item.slug) && seen.add(item.slug))
      .map(({ slug, name }) => ({ slug, name }))
      .slice(0, max);
  } catch {
    return [];
  }
}

export function hasSaved(list: SavedItem[], slug: string): boolean {
  return list.some((item) => item.slug === slug);
}
