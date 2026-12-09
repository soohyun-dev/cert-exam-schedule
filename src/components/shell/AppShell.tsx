import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { SidebarFavorites } from "@/components/favorites/SidebarFavorites";
import { POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { examPagePath, getQualifications } from "@/lib/data/repository";
import { SITE } from "@/lib/site";
import { BottomTabBar, SideNav } from "./SideNav";

/** 사이드바에 바로가기로 둘 인기 종목 수 */
const SIDEBAR_POPULAR_COUNT = 8;

function popularLinks() {
  const bySlugName = new Map(getQualifications().map((q) => [q.name, q.slug]));
  return POPULAR_QUALIFICATIONS.slice(0, SIDEBAR_POPULAR_COUNT).flatMap((name) => {
    const slug = bySlugName.get(name);
    return slug ? [{ name, href: examPagePath(slug) }] : [];
  });
}

/**
 * 화면 틀: 데스크톱(lg 이상)은 왼쪽 고정 사이드바 + 전체 너비 본문,
 * 모바일은 상단 로고 바 + 하단 탭바.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-white lg:flex">
        <div className="px-5 pt-6 pb-5">
          <Link href="/" aria-label={`${SITE.name} 홈`} className="press inline-flex rounded-xl">
            <Logo />
          </Link>
        </div>
        <nav aria-label="주 메뉴" className="flex-1 space-y-8 overflow-y-auto px-3 pb-6">
          <SideNav />
          <SidebarFavorites />
          <section aria-labelledby="sidebar-popular">
            <h2 id="sidebar-popular" className="px-3 pb-2 text-xs font-semibold text-sub">
              인기 종목
            </h2>
            <ul className="space-y-0.5">
              {popularLinks().map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="press block truncate rounded-xl px-3 py-2 text-sm text-ink/80 hover:bg-canvas hover:text-ink">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </nav>
        <p className="border-t border-line px-5 py-4 text-[11px] leading-relaxed text-sub">
          공공데이터포털 · 한국산업인력공단 데이터. 큐넷 공고 기준, 참고용.
        </p>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center border-b border-line bg-white/95 px-5 backdrop-blur lg:hidden">
        <Link href="/" aria-label={`${SITE.name} 홈`} className="press rounded-xl">
          <Logo />
        </Link>
      </header>

      <div className="lg:pl-60">
        <main className="px-5 pt-6 pb-28 sm:px-8 lg:px-10 lg:pt-10 lg:pb-16">{children}</main>
        <footer className="px-5 pb-28 text-center text-xs text-sub sm:px-8 lg:hidden">
          데이터 출처: 공공데이터포털 · 한국산업인력공단. 큐넷 공고 기준이며 참고용입니다.
        </footer>
      </div>

      <BottomTabBar />
    </div>
  );
}
