"use client";

import { useFavorites } from "@/lib/favorites/useFavorites";
import type { FavoriteItem } from "@/lib/favorites/favorites";
import { StarIcon } from "./StarIcon";

/** 종목 상세의 즐겨찾기 버튼. 누르면 별이 톡 튀며 채워진다 */
export function FavoriteButton({ item }: { item: FavoriteItem }) {
  const { isReady, isFavorite, toggle } = useFavorites();
  const isOn = isFavorite(item.slug);

  return (
    <button
      type="button"
      onClick={() => toggle(item)}
      disabled={!isReady}
      aria-pressed={isOn}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-0 ${
        isOn
          ? "bg-brand-soft text-brand-strong"
          : "bg-white text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
      }`}
    >
      <span
        key={String(isOn)}
        className={isOn ? "animate-pop text-brand-bright" : "text-sub"}
      >
        <StarIcon isFilled={isOn} />
      </span>
      {isOn ? "내 종목" : "즐겨찾기"}
    </button>
  );
}
