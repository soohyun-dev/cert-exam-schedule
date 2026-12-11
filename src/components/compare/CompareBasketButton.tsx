"use client";

import { isBasketFull } from "@/lib/compare/basket";
import { MAX_COMPARE } from "@/lib/compare/compare";
import { useCompareBasket } from "@/lib/compare/useCompareBasket";
import type { SavedItem } from "@/lib/utils/savedList";

/** 종목 페이지의 "비교에 담기". 담은 종목은 화면 아래 비교함에 모인다 */
export function CompareBasketButton({ item }: { item: SavedItem }) {
  const { items, toggle } = useCompareBasket();
  const isIn = items.some((saved) => saved.slug === item.slug);
  const isBlocked = !isIn && isBasketFull(items);

  return (
    <button
      type="button"
      onClick={() => toggle(item)}
      disabled={isBlocked}
      aria-pressed={isIn}
      title={isBlocked ? `비교함은 ${MAX_COMPARE}개까지 담을 수 있어요` : undefined}
      className={`inline-flex shrink-0 items-center rounded-full px-4 py-2.5 text-sm font-bold disabled:opacity-50 ${
        isIn ? "bg-brand-soft text-brand-strong" : "bg-white text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
      }`}
    >
      {isIn ? "비교함에 담음" : isBlocked ? `비교함 가득 (${MAX_COMPARE}개)` : "비교에 담기"}
    </button>
  );
}
