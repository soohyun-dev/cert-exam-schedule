import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import { getRefreshedAt, getSeasonYears, getYearSeason, seasonPagePath } from "@/lib/data/repository";
import { formatShortPeriod } from "@/lib/schedule/date";
import { gradeTitleOf, isAnnounced, registrationsByMonth } from "@/lib/schedule/season";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";

// 스냅샷이 담은 해(올해·내년)만 만든다. 다른 해는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getSeasonYears().map((year) => ({ year: String(year) }));
}

async function findSeason(params: PageProps<"/schedule/[year]">["params"]) {
  return getYearSeason(Number((await params).year));
}

export async function generateMetadata({ params }: PageProps<"/schedule/[year]">): Promise<Metadata> {
  const season = await findSeason(params);
  if (!season) return {};
  const { year } = season;
  return pageMetadata({
    title: `${year} 자격증 시험일정 | 기사·기능사·국가전문자격 원서접수 월별 정리`,
    description: `${year}년 국가기술자격(기술사·기능장·기사·산업기사·기능사)과 국가전문자격 시험일정을 등급별·월별로 정리했습니다. 원서접수·시험일·합격발표를 한눈에 확인하세요.`,
    path: seasonPagePath(year),
  });
}

export default async function YearSchedulePage({ params }: PageProps<"/schedule/[year]">) {
  const season = await findSeason(params);
  if (!season) notFound();
  const { year } = season;
  const months = registrationsByMonth(season.groups, year);
  const pageUrl = `${SITE.url}${seasonPagePath(year)}`;
  const hasPendingGrades = season.grades.some((grade) => !isAnnounced(grade));

  return (
    <div className="animate-rise space-y-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: SITE.name, url: SITE.url },
          { name: `${year} 시험일정`, url: pageUrl },
        ])}
      />
      <PageHeader
        title={
          <>
            <span className="text-brand-strong">{year}</span> 자격증 시험일정
          </>
        }
        description="등급별 정기 시험과 월별 원서접수를 한 페이지에 모았습니다. 큐넷 공고 기준이며 매일 확인해 반영합니다."
      />

      <section className="space-y-3" aria-labelledby="grades-heading">
        <SectionHeader id="grades-heading" title="등급별 시험일정" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {season.grades.map((grade) => (
            <li key={grade.grade}>
              <Link href={seasonPagePath(year, grade.grade)} className="press block h-full rounded-card bg-white p-4 hover:ring-2 hover:ring-brand/30">
                <p className="font-bold">{gradeTitleOf(grade.grade)}</p>
                <p className="mt-1 text-sm text-sub">
                  {isAnnounced(grade) ? `정기 ${grade.groups.length}회${grade.continuous.length > 0 ? ` · 상시 ${grade.continuous.length}종목` : ""}` : "공고 전"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
        {hasPendingGrades && (
          <p className="text-sm text-sub">
            &lsquo;공고 전&rsquo;인 등급은 큐넷이 {year}년 일정을 공고하면 다음 날 자동으로 반영됩니다. 국가기술자격은 보통 전년도 12월에 1년 일정을
            한꺼번에 공고합니다.
          </p>
        )}
      </section>

      <section className="space-y-4" aria-labelledby="months-heading">
        <SectionHeader id="months-heading" title={`${year}년 월별 원서접수`} description="정기 시험 기준입니다. 상시 시험은 등급 페이지에서 확인하세요." />
        {months.length === 0 ? (
          <p className="rounded-card bg-white p-5 text-sm text-sub">아직 공고된 {year}년 원서접수 일정이 없습니다.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {months.map(({ month, items }) => (
              <section key={month} id={`month-${month}`} className="rounded-card bg-white p-5" aria-labelledby={`month-${month}-heading`}>
                <h3 id={`month-${month}-heading`} className="font-bold">
                  {month}월 원서접수
                </h3>
                <ul className="mt-2 divide-y divide-line text-sm">
                  {items.map((item) => (
                    <li key={`${item.group.key}-${item.label}-${item.period.start}`} className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 py-2">
                      <Link href={seasonPagePath(year, item.group.grades[0])} className="hover:underline">
                        {item.group.title} <span className="text-sub">{item.label}</span>
                      </Link>
                      <span className="num text-ink">{formatShortPeriod(item.period)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-sub">큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각과 응시자격은 큐넷 공고 원문을 확인하세요.</p>
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}
