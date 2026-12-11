"use client";

import Link from "@/components/common/Link";
import { usePathname } from "next/navigation";
import { useFavorites } from "@/lib/favorites/useFavorites";
import { NavIcon } from "./NavIcon";
import { NavPendingHint } from "./NavPendingHint";
import { SIDEBAR_ID } from "./sidebarId";
import { useMobileSidebar } from "./useMobileSidebar";
import { isActiveNav, NAV_ITEMS } from "./navItems";

/** 데스크톱 사이드바 메뉴. 현재 경로 표시에 pathname이 필요해 클라이언트 컴포넌트 */
export function SideNav() {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const isActive = isActiveNav(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`press flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-semibold ${
                isActive ? "bg-brand-soft text-brand-strong" : "text-sub hover:bg-canvas hover:text-ink"
              }`}
            >
              <span className="relative flex">
                <NavIcon name={item.icon} />
                <NavPendingHint />
              </span>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 모바일 하단 탭바에 바로 두는 메뉴. 나머지(비교·소개 등)는 '더보기'(메뉴 서랍)로 */
const TAB_HREFS = ["/", "/calendar", "/ranking"];
const TAB_ITEMS = NAV_ITEMS.filter((item) => TAB_HREFS.includes(item.href));
const TAB = "press flex w-full flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-semibold";

/**
 * 모바일 하단 탭바: 홈 · 달력 · 순위 · 내 종목 · 더보기.
 * 내 종목은 재방문의 입구라 탭에 두고(즐겨찾기 수 배지), 비교·소개는 더보기(메뉴 서랍)로 옮겼다.
 */
export function BottomTabBar() {
  const pathname = usePathname();
  const { favorites } = useFavorites();
  const { isOpen, open } = useMobileSidebar();
  return (
    <nav aria-label="주 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t print:hidden border-line bg-white/95 backdrop-blur lg:hidden">
      <ul className="flex pb-[max(6px,env(safe-area-inset-bottom))]">
        {TAB_ITEMS.map((item) => {
          const isActive = isActiveNav(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link href={item.href} aria-current={isActive ? "page" : undefined} className={`${TAB} ${isActive ? "text-brand-strong" : "text-sub"}`}>
                <span className="relative flex">
                  <NavIcon name={item.icon} className="h-6 w-6" />
                  <NavPendingHint />
                </span>
                {item.shortLabel}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <Link href="/#my-exams" className={`${TAB} text-sub`}>
            <span className="relative">
              <NavIcon name="star" className="h-6 w-6" />
              {favorites.length > 0 && (
                <span className="absolute -top-1 -right-2.5 min-w-4 rounded-full bg-brand px-1 text-center text-[10px] leading-4 font-bold text-white">
                  {favorites.length}
                </span>
              )}
            </span>
            내 종목
          </Link>
        </li>
        <li className="flex-1">
          <button type="button" onClick={() => open()} aria-expanded={isOpen} aria-controls={SIDEBAR_ID} className={`${TAB} text-sub`}>
            <NavIcon name="more" className="h-6 w-6" />
            더보기
          </button>
        </li>
      </ul>
    </nav>
  );
}
