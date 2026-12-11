import { hasSaved, parseSavedList, type SavedItem } from "../utils/savedList";
import { MAX_COMPARE } from "./compare";

/*
 * 비교함: 종목 페이지에서 "비교에 담기"로 모아 두고 한 번에 비교한다. 브라우저에만 저장.
 * 꽉 차면(3개) 더 담지 않는다 — 몰래 밀어내면 무엇이 빠졌는지 모르기 때문.
 */
export function parseBasket(raw: string | null): SavedItem[] {
  return parseSavedList(raw, MAX_COMPARE);
}

export function isBasketFull(basket: SavedItem[]): boolean {
  return basket.length >= MAX_COMPARE;
}

/** 있으면 빼고, 없으면 뒤에 담는다. 꽉 찼으면 그대로 */
export function toggleBasket(basket: SavedItem[], item: SavedItem): SavedItem[] {
  if (hasSaved(basket, item.slug)) return basket.filter((saved) => saved.slug !== item.slug);
  if (isBasketFull(basket)) return basket;
  return [...basket, { slug: item.slug, name: item.name }];
}

/** 비교 페이지 주소 */
export function compareHrefOf(slugs: string[]): string {
  return slugs.length > 0 ? `/compare?items=${slugs.map(encodeURIComponent).join(",")}` : "/compare";
}
