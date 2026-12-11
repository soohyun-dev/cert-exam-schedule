"use client";

import { MENU_ITEM, Popover } from "@/components/common/Popover";
import { isBasketFull } from "@/lib/compare/basket";
import { MAX_COMPARE } from "@/lib/compare/compare";
import { useCompareBasket } from "@/lib/compare/useCompareBasket";
import type { SavedItem } from "@/lib/utils/savedList";

/** 종목 머리의 더보기(⋯): 드물게 쓰는 비교함 담기. 담은 종목은 화면 아래 비교함에 모인다 */
export function ExamMoreMenu({ item }: { item: SavedItem }) {
  const { items, toggle } = useCompareBasket();
  const isIn = items.some((saved) => saved.slug === item.slug);
  const isBlocked = !isIn && isBasketFull(items);

  return (
    <Popover
      label="이 종목 더보기"
      triggerClassName="press inline-flex size-10.5 items-center justify-center rounded-full bg-white text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
      trigger={
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      }
    >
      {(close) => (
        <button type="button" aria-pressed={isIn} disabled={isBlocked} className={MENU_ITEM} onClick={() => (close(), toggle(item))}>
          <span aria-hidden>{isIn ? "✓" : "⇄"}</span>
          {isIn ? "비교함에서 빼기" : isBlocked ? `비교함 가득 (${MAX_COMPARE}개)` : "비교에 담기"}
        </button>
      )}
    </Popover>
  );
}
