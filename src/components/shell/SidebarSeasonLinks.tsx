import Link from "@/components/common/Link";
import { getSeasonYears } from "@/lib/data/repository";
import { seasonPagePath } from "@/lib/schedule/season";

/** 사이드바: 연도별 시험일정 페이지로 (모든 페이지에 들어가는 내부 링크) */
export function SidebarSeasonLinks() {
  return (
    <section aria-labelledby="sidebar-season">
      <h2 id="sidebar-season" className="px-3 pb-2 text-xs font-semibold text-sub">
        연도별 시험일정
      </h2>
      <ul className="space-y-0.5">
        {getSeasonYears().map((year) => (
          <li key={year}>
            <Link href={seasonPagePath(year)} className="press block rounded-xl px-3 py-2 text-sm font-semibold text-ink/80 hover:bg-canvas hover:text-ink">
              {year} 시험일정
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
