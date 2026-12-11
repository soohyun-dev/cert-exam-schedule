"use client";

import Link from "@/components/common/Link";
import { usePathname } from "next/navigation";
import { useFavorites } from "@/lib/favorites/useFavorites";
import { StarIcon } from "./StarIcon";

/** 사이드바 '내 종목' 바로가기 */
export function SidebarFavorites() {
  const { favorites, isReady } = useFavorites();
  const pathname = usePathname();
  if (!isReady) return null;

  return (
    <section aria-labelledby="sidebar-favorites">
      <h2
        id="sidebar-favorites"
        className="flex items-center gap-1 px-3 pb-2 text-xs font-semibold text-sub"
      >
        <StarIcon isFilled className="h-3.5 w-3.5 text-brand-bright" />내 종목
      </h2>
      {favorites.length === 0 ? (
        <p className="px-3 text-xs leading-relaxed text-sub">
          종목 페이지에서 ☆를 누르면 여기에 모여요.
        </p>
      ) : (
        <ul className="space-y-0.5">
          {favorites.map((item) => {
            const href = `/exam/${item.slug}`;
            const isActive = decodeURIComponent(pathname) === href;
            return (
              <li key={item.slug}>
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`press block truncate rounded-xl px-3 py-2 text-sm ${isActive ? "bg-brand-soft font-semibold text-brand-strong" : "text-ink/80 hover:bg-canvas hover:text-ink"}`}
                >
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
