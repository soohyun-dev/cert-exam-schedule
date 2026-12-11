import Link from "@/components/common/Link";
import { FreshnessPill } from "@/components/freshness/FreshnessPill";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { toSlug } from "@/lib/data/qualifications";
import { seasonPagePath } from "@/lib/schedule/season";

/** 검색창 아래 바로가기로 둘 인기 종목 수 */
const HERO_POPULAR_COUNT = 10;

interface HomeHeroProps {
  popularNames: readonly string[];
  /** 인기 국가전문자격 */
  professionalNames: readonly string[];
  /** 연도별 시험일정 페이지가 있는 해 */
  seasonYears: readonly number[];
  /** 공식 API에서 마지막으로 확인한 시각 */
  checkedAt: string;
}

interface Shortcut {
  label: string;
  href: string;
}

const toExamShortcut = (name: string): Shortcut => ({ label: name, href: `/exam/${toSlug(name)}` });

/** 메인 맨 위: 소개 문구, 종목 검색, 자주 찾는 종목 */
export function HomeHero({
  popularNames,
  professionalNames,
  seasonYears,
  checkedAt,
}: HomeHeroProps) {
  return (
    <section
      className="relative min-w-0 rounded-card bg-gradient-to-br from-brand-soft via-white to-white p-6 sm:p-8"
      aria-labelledby="home-title"
    >
      {/* 모바일은 제목 줄 오른쪽 위에 작게 (첫 화면 세로 공간 절약) */}
      <FreshnessPill checkedAt={checkedAt} isCompactOnMobile className="absolute top-5 right-5 sm:static" />
      <p className="mt-5 hidden text-[13px] font-semibold text-brand-strong sm:block">
        원서접수부터 합격발표까지
      </p>
      <h1
        id="home-title"
        className="text-[24px] leading-tight font-bold tracking-tight sm:mt-1 sm:text-[32px]"
      >
        국가자격 시험일정
      </h1>
      {/* 모바일 첫 화면은 안내문보다 검색과 오늘 일정이 먼저 보이게 설명을 감춘다 */}
      <p className="mt-2 hidden text-[15px] text-sub sm:block">
        기능사·기사·기술사부터 세무사·공인노무사 같은 전문자격까지, 일정을 종목별로 한눈에 확인하세요.
      </p>
      <div className="mt-4 sm:mt-6">
        <QualificationSearch />
      </div>
      <div className="mt-5 space-y-3">
        <ShortcutRow title="자주 찾는 종목" links={popularNames.slice(0, HERO_POPULAR_COUNT).map(toExamShortcut)} />
        <ShortcutRow title="전문자격" links={professionalNames.map(toExamShortcut)} />
        {/* 연도별 일정은 모바일에서는 메뉴 서랍에 있다 */}
        <div className="hidden sm:block">
          <ShortcutRow title="연도별 시험일정" links={seasonYears.map((year) => ({ label: `${year} 시험일정`, href: seasonPagePath(year) }))} />
        </div>
      </div>
    </section>
  );
}

/** 바로가기 칩 한 줄. 모바일은 가로 스크롤, 넓은 화면은 줄바꿈 */
function ShortcutRow({ title, links }: { title: string; links: Shortcut[] }) {
  return (
    <div>
      <h2 className="text-xs font-semibold text-sub">{title}</h2>
      {/*
        모바일 가로 스크롤: 오른쪽 끝을 흐리게 해 더 넘길 수 있음을 보여 준다. 스냅 위치도 카드 여백(scroll-px)에 맞춰 첫 칩이 가장자리에 붙지 않게.
        가로 스크롤 영역은 세로로도 잘라내므로, 칩 바깥에 그리는 테두리(그림자)와 누름 효과가 잘리지 않게 위아래 여백(py-1)을 둔다.
      */}
      <ul className="-mx-6 mt-1 flex snap-x scroll-px-6 gap-2 overflow-x-auto px-6 py-1 [mask-image:linear-gradient(to_right,black_80%,transparent)] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]">
        {links.map(({ label, href }) => (
          <li key={href} className="shrink-0 snap-start">
            <Link
              href={href}
              className="press inline-block rounded-full bg-white px-3 py-1.5 text-sm font-medium shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
