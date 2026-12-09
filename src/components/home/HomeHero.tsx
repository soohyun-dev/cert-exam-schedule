import Link from "next/link";
import { FreshnessPill } from "@/components/freshness/FreshnessPill";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { toSlug } from "@/lib/data/qualifications";
import type { SearchItem } from "@/lib/search/searchQualifications";

/** 검색창 아래 바로가기로 둘 인기 종목 수 */
const HERO_POPULAR_COUNT = 10;

interface HomeHeroProps {
  searchItems: SearchItem[];
  popularNames: readonly string[];
  /** 인기 국가전문자격 */
  professionalNames: readonly string[];
  /** 공식 API에서 마지막으로 확인한 시각 */
  checkedAt: string;
}

/** 메인 맨 위: 소개 문구, 종목 검색, 자주 찾는 종목 */
export function HomeHero({
  searchItems,
  popularNames,
  professionalNames,
  checkedAt,
}: HomeHeroProps) {
  return (
    <section
      className="relative min-w-0 rounded-card bg-gradient-to-br from-brand-soft via-white to-white p-6 sm:p-8"
      aria-labelledby="home-title"
    >
      <FreshnessPill checkedAt={checkedAt} />
      <p className="mt-5 text-[13px] font-semibold text-brand-strong">
        원서접수부터 합격발표까지
      </p>
      <h1
        id="home-title"
        className="mt-1 text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]"
      >
        국가자격 시험일정
      </h1>
      <p className="mt-2 text-[15px] text-sub">
        기능사·기사·기술사부터 세무사·공인노무사 같은 전문자격까지, 일정을 종목별로 한눈에 확인하세요.
      </p>
      <div className="mt-6">
        <QualificationSearch items={searchItems} />
      </div>
      <div className="mt-5 space-y-3">
        <ShortcutRow title="자주 찾는 종목" names={popularNames.slice(0, HERO_POPULAR_COUNT)} />
        <ShortcutRow title="전문자격" names={professionalNames} />
      </div>
    </section>
  );
}

/** 종목 바로가기 칩 한 줄. 모바일은 가로 스크롤, 넓은 화면은 줄바꿈 */
function ShortcutRow({ title, names }: { title: string; names: readonly string[] }) {
  return (
    <div>
      <h2 className="text-xs font-semibold text-sub">{title}</h2>
      <ul className="-mx-6 mt-2 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {names.map((name) => (
          <li key={name} className="shrink-0">
            <Link
              href={`/exam/${toSlug(name)}`}
              className="press inline-block rounded-full bg-white px-3 py-1.5 text-sm font-medium shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
