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
  /** "알림 받기"가 내려갈 곳 */
  alertAnchorId: string;
}

/** 이만큼 넘게 움직였을 때만 방향을 바꾼다 (손가락 떨림·관성 끝의 작은 움직임에 깜빡이지 않게) */
const SCROLL_DIRECTION_THRESHOLD_PX = 12;

/** 아래로 내리는 중인지. 읽으며 내려갈 땐 바를 숨겨 본문을 가리지 않고, 위로 올리면 다시 보인다 */
function useIsScrollingDown(): boolean {
  const [isScrollingDown, setIsScrollingDown] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const delta = window.scrollY - lastY;
      if (Math.abs(delta) < SCROLL_DIRECTION_THRESHOLD_PX) return;
      setIsScrollingDown(delta > 0);
      lastY = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return isScrollingDown;
}

/**
 * 모바일 종목 페이지: 머리의 버튼이 스크롤로 사라지면 즐겨찾기·알림 받기·공유를 탭바 위 한 줄로 띄운다(기획안 행동 바).
 * 아래로 내리는 동안은 숨기고(탭바와 겹쳐 화면 아래를 가리므로) 위로 올리면 다시 보인다. 비교함이 떠 있으면 같은 자리라 숨긴다. 데스크톱은 버튼이 늘 가까워 띄우지 않는다.
 */
export function ExamActionBar({ item, shareTitle, shareText, watchId, alertAnchorId }: ExamActionBarProps) {
  const [hasScrolledPast, setHasScrolledPast] = useState(false);
  const { items: basket } = useCompareBasket();
  const isScrollingDown = useIsScrollingDown();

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
      aria-hidden={isScrollingDown || undefined}
      inert={isScrollingDown}
      className={`fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex animate-rise items-center gap-2 rounded-card bg-white p-2 shadow-[0_12px_32px_rgba(16,24,20,0.16)] transition-[translate,opacity] duration-200 lg:hidden ${
        isScrollingDown ? "pointer-events-none translate-y-[calc(100%+5rem)] opacity-0" : ""
      }`}
    >
      <FavoriteButton item={item} />
      <a
        href={`#${alertAnchorId}`}
        className="press flex-1 rounded-full bg-brand py-2.5 text-center text-sm font-bold text-white hover:bg-brand-strong"
      >
        🔔 알림 받기
      </a>
      <ShareButton title={shareTitle} text={shareText} />
    </div>,
    document.body,
  );
}
