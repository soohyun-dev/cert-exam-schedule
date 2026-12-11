"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShareButton } from "@/components/common/ShareButton";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { useCompareBasket } from "@/lib/compare/useCompareBasket";
import type { SavedItem } from "@/lib/utils/savedList";

interface ExamActionBarProps {
  item: SavedItem;
  shareTitle: string;
  shareText: string;
  /** 이 요소(머리의 버튼 줄)가 위로 지나가면 바를 띄운다 */
  watchId: string;
  /** "캘린더에 추가"가 내려갈 곳 */
  calendarAnchorId: string;
}

/**
 * 모바일 종목 페이지: 머리의 버튼이 스크롤로 사라지면 즐겨찾기·캘린더·공유를 탭바 위 한 줄로 띄운다(기획안 행동 바).
 * 비교함이 떠 있으면 같은 자리라 숨긴다. 데스크톱은 버튼이 늘 가까워 띄우지 않는다.
 */
export function ExamActionBar({ item, shareTitle, shareText, watchId, calendarAnchorId }: ExamActionBarProps) {
  const [hasScrolledPast, setHasScrolledPast] = useState(false);
  const { items: basket } = useCompareBasket();

  useEffect(() => {
    const target = document.getElementById(watchId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setHasScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(target);
    return () => observer.disconnect();
  }, [watchId]);

  if (!hasScrolledPast || basket.length > 0) return null;
  // 본문(article)의 등장 애니메이션 transform 안에서는 fixed가 화면이 아니라 본문 기준이 되므로 body에 그린다
  return createPortal(
    <div
      role="toolbar"
      aria-label="종목 바로 하기"
      className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex animate-rise items-center gap-2 rounded-card bg-white p-2 shadow-[0_12px_32px_rgba(16,24,20,0.16)] lg:hidden"
    >
      <FavoriteButton item={item} />
      <a
        href={`#${calendarAnchorId}`}
        className="press flex-1 rounded-full bg-brand py-2.5 text-center text-sm font-bold text-white hover:bg-brand-strong"
      >
        캘린더에 추가
      </a>
      <ShareButton title={shareTitle} text={shareText} />
    </div>,
    document.body,
  );
}
