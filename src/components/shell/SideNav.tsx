"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "./NavIcon";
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
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** 모바일 하단 탭바 */
export function BottomTabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="주 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur lg:hidden">
      <ul className="flex pb-[max(6px,env(safe-area-inset-bottom))]">
        {NAV_ITEMS.map((item) => {
          const isActive = isActiveNav(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`press flex flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-semibold ${isActive ? "text-brand-strong" : "text-sub"}`}
              >
                <NavIcon name={item.icon} className="h-6 w-6" />
                {item.shortLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
