import { TextSizeButton } from "./TextSizeButton";
import Link from "@/components/common/Link";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { CompareTray } from "@/components/compare/CompareTray";
import { PartnerAdCard } from "@/components/ads/PartnerAdCard";
import { SidebarFavorites } from "@/components/favorites/SidebarFavorites";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { getQualifications } from "@/lib/data/repository";
import { SITE } from "@/lib/site";
import { MobileMenuButton, MobileSearchButton } from "./MobileMenuButton";
import { NavigationProgress } from "./NavigationProgress";
import { SidebarDirectory } from "./SidebarDirectory";
import { SidebarPanel } from "./SidebarPanel";
import { SidebarSeasonLinks } from "./SidebarSeasonLinks";
import { BottomTabBar, SideNav } from "./SideNav";
/**
 * 화면 틀: 데스크톱(lg 이상)은 왼쪽 고정 사이드바 + 전체 너비 본문,
 * 모바일은 상단 로고 바(메뉴 버튼 → 같은 사이드바가 서랍으로) + 하단 탭바.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <SidebarPanel>
        <div className="space-y-4 px-4 pt-6 pb-4">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label={`${SITE.name} 홈`} className="press ml-1 inline-flex rounded-xl">
              <Logo />
            </Link>
            {/* 모바일은 상단 바에 같은 버튼이 있다 */}
            <TextSizeButton className="hidden lg:flex" />
          </div>
          <QualificationSearch variant="sidebar" />
        </div>
        <nav aria-label="주 메뉴" className="flex-1 space-y-8 overflow-y-auto overscroll-contain px-3 pb-6">
          <SideNav />
          <SidebarFavorites />
          <SidebarSeasonLinks />
          <SidebarDirectory qualifications={getQualifications()} />
        </nav>
        <div className="space-y-1 border-t border-line px-5 py-4 text-[11px] leading-relaxed text-sub">
          <p>공공데이터포털 · 한국산업인력공단 데이터. 큐넷 공고 기준, 참고용.</p>
          <p>
            관련 문의:{" "}
            <a href={`mailto:${SITE.contactEmail}`} className="hover:underline">
              {SITE.contactEmail}
            </a>
          </p>
        </div>
      </SidebarPanel>

      <header className="sticky top-0 z-20 print:hidden flex h-14 items-center justify-between border-b border-line bg-white/95 px-5 backdrop-blur lg:hidden">
        <Link href="/" aria-label={`${SITE.name} 홈`} className="press rounded-xl">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <TextSizeButton />
          <MobileSearchButton />
          <MobileMenuButton />
        </div>
      </header>

      {/* 인쇄할 때는 본문만 (계획표 인쇄·PDF) */}
      <div className="lg:pl-60 print:pl-0">
        {/* 본문과 하단(광고·출처) 사이는 홈 섹션 간격(space-y-12)과 같게. 하단 탭바 여백은 footer가 진다 */}
        <main className="px-5 pt-6 pb-12 sm:px-8 lg:px-10 lg:pt-10 print:p-0">{children}</main>
        <footer className="space-y-4 px-5 pb-28 text-center text-xs text-sub sm:px-8 lg:px-10 lg:pb-10 print:hidden">
          <PartnerAdCard />
          {/* 데스크톱은 사이드바 아래에 같은 출처 안내가 있다 */}
          <p className="lg:hidden">데이터 출처: 공공데이터포털 · 한국산업인력공단. 큐넷 공고 기준이며 참고용입니다.</p>
        </footer>
      </div>

      <CompareTray />
      <BottomTabBar />
      {/* 주소의 검색 파라미터를 읽어서 정적 내보내기에선 Suspense가 필요하다 */}
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
    </div>
  );
}
