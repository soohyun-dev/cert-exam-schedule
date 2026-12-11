"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { SIDEBAR_ID } from "./sidebarId";
import { mobileSidebarStore } from "./mobileSidebarStore";
import { useMobileSidebar } from "./useMobileSidebar";

/**
 * 사이드바 틀. 데스크톱(lg 이상)은 왼쪽에 고정, 모바일은 왼쪽에서 밀려 나오는 서랍.
 * 내용(종목 600여 개 링크)은 서버에서 한 번만 그려 children으로 받는다 — 모바일용으로 따로 그리지 않음.
 */
export function SidebarPanel({ children }: { children: ReactNode }) {
  const { isOpen, close } = useMobileSidebar();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const searchInput = panelRef.current?.querySelector<HTMLInputElement>("input");
    const shouldFocusSearch = mobileSidebarStore.getInitialFocus() === "search" && searchInput;
    (shouldFocusSearch ? searchInput : closeButtonRef.current)?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    // 서랍이 열린 동안 뒤 본문이 함께 스크롤되지 않게 (스크롤 주체가 html인 브라우저도 있어 둘 다 막는다)
    const root = document.documentElement;
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    document.body.style.overflow = "hidden";
    root.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      root.style.overflow = previousRootOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen, close]);

  // 지금 페이지로 가는 링크를 눌러도 닫히도록 (경로가 바뀌는 이동은 저장소가 알아서 닫음)
  const closeOnLinkClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("a")) close();
  };

  return (
    <>
      <div
        aria-hidden
        onClick={close}
        className={`fixed inset-0 z-40 touch-none bg-ink/30 print:hidden transition-opacity duration-200 lg:hidden ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        ref={panelRef}
        id={SIDEBAR_ID}
        aria-label="사이드바"
        onClick={closeOnLinkClick}
        className={`fixed inset-y-0 left-0 z-50 flex print:hidden w-72 max-w-[85vw] flex-col border-r border-line bg-white duration-200 ease-out lg:visible lg:z-30 lg:w-60 lg:translate-x-0 ${
          // 열 때는 바로 보이게(보이기 전엔 포커스를 줄 수 없음), 닫을 때만 밀려 나간 뒤 숨긴다
          isOpen ? "visible translate-x-0 shadow-xl transition-[translate] lg:shadow-none" : "invisible -translate-x-full transition-[translate,visibility]"
        }`}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={close}
          aria-label="메뉴 닫기"
          className="press absolute top-5 right-3 flex size-9 items-center justify-center rounded-xl text-sub hover:bg-canvas hover:text-ink lg:hidden"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        {children}
      </aside>
    </>
  );
}
