"use client";

import { SIDEBAR_ID } from "./sidebarId";
import { useMobileSidebar } from "./useMobileSidebar";

/** 모바일 상단 바의 메뉴 버튼 (사이드바 서랍 열기) */
export function MobileMenuButton() {
  const { isOpen, open } = useMobileSidebar();
  return (
    <button
      type="button"
      onClick={() => open()}
      aria-label="메뉴 열기"
      aria-expanded={isOpen}
      aria-controls={SIDEBAR_ID}
      className="press -mr-2 flex size-10 items-center justify-center rounded-xl text-ink hover:bg-canvas lg:hidden"
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
}

/** 모바일 상단 바의 검색 버튼: 메뉴 서랍을 열고 그 안의 종목 검색에 바로 입력하게 한다 */
export function MobileSearchButton() {
  const { open } = useMobileSidebar();
  return (
    <button
      type="button"
      onClick={() => open("search")}
      aria-label="종목 검색"
      className="press flex size-10 items-center justify-center rounded-xl text-ink hover:bg-canvas lg:hidden"
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </svg>
    </button>
  );
}

