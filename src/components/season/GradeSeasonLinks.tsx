import Link from "@/components/common/Link";
import { getSeasonYears } from "@/lib/data/repository";
import type { Grade } from "@/lib/data/types";
import { gradeTitleOf, seasonPagePath } from "@/lib/schedule/season";

/** 종목 페이지 옆: 같은 등급의 올해·내년 전체 일정 페이지로 */
export function GradeSeasonLinks({ grade, year }: { grade: Grade; year: number }) {
  const years = getSeasonYears().filter((seasonYear) => seasonYear >= year);
  if (years.length === 0) return null;
  const name = gradeTitleOf(grade);

  return (
    <nav aria-labelledby="grade-season-heading" className="rounded-card bg-white p-5">
      <h2 id="grade-season-heading" className="font-bold">
        {name} 전체 시험일정
      </h2>
      <p className="mt-1 text-sm text-sub">같은 등급의 회차별 원서접수·시험일을 한 페이지에서 봅니다.</p>
      <ul className="mt-3 space-y-1">
        {years.map((seasonYear) => (
          <li key={seasonYear}>
            <Link
              href={seasonPagePath(seasonYear, grade)}
              className="press flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-canvas"
            >
              {seasonYear} {name} 시험일정
              <span className="text-sub" aria-hidden>
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
