import type { Metadata } from "next";
import Link from "@/components/common/Link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { RegistrationList } from "@/components/season/MonthlyRegistrations";
import { PageHeader } from "@/components/ui/headers";
import { getRefreshedAt, getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { adjacentMonths, monthPagePath, registrationsByMonth, seasonPagePath } from "@/lib/schedule/season";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";

// 접수가 있는 달만 만든다 (빈 달 페이지는 검색에 도움이 안 됨). 다른 주소는 404.
export const dynamicParams = false;

function monthsOf(year: number) {
  const season = getYearSeason(year);
  return season ? registrationsByMonth(season.groups, year) : [];
}

export function generateStaticParams() {
  return getSeasonYears().flatMap((year) =>
    monthsOf(year)
      .filter((month) => month.rows.length > 0)
      .map((month) => ({ year: String(year), month: String(month.month) })),
  );
}

async function findMonth(params: PageProps<"/schedule/[year]/month/[month]">["params"]) {
  const { year: yearParam, month: monthParam } = await params;
  const year = Number(yearParam);
  const months = monthsOf(year);
  const current = months.find((m) => m.month === Number(monthParam));
  return current && current.rows.length > 0 ? { year, months, current } : null;
}

export async function generateMetadata({ params }: PageProps<"/schedule/[year]/month/[month]">): Promise<Metadata> {
  const found = await findMonth(params);
  if (!found) return {};
  const { year, current } = found;
  const groupNames = [...new Set(current.rows.map((row) => row.groupLabel))].slice(0, 4).join("·");
  return pageMetadata({
    // 묶음 이름은 여러 종목이 붙어 길어지므로(호텔관리사·호텔경영사…) 제목엔 건수만, 이름은 설명에
    title: `${year}년 ${current.month}월 자격증 원서접수 일정 | ${current.rows.length}건 접수 기간 한눈에`,
    description: `${year}년 ${current.month}월에 원서접수가 시작하는 국가기술자격·국가전문자격 ${current.rows.length}건(${groupNames} 등)의 접수 기간을 한 페이지에 모았습니다.`,
    path: monthPagePath(year, current.month),
  });
}

export default async function MonthRegistrationPage({ params }: PageProps<"/schedule/[year]/month/[month]">) {
  const found = await findMonth(params);
  if (!found) notFound();
  const { year, months, current } = found;
  const { previous, next } = adjacentMonths(months, current.month);
  const pageUrl = `${SITE.url}${monthPagePath(year, current.month)}`;

  return (
    <div className="animate-rise space-y-6">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: SITE.name, url: SITE.url },
          { name: `${year} 시험일정`, url: `${SITE.url}${seasonPagePath(year)}` },
          { name: `${current.month}월 원서접수`, url: pageUrl },
        ])}
      />
      <nav aria-label="경로" className="text-sm text-sub">
        <Link href={seasonPagePath(year)} className="hover:underline">
          {year} 시험일정
        </Link>{" "}
        › {current.month}월 원서접수
      </nav>
      <PageHeader
        title={
          <>
            {year}년 <span className="text-brand-strong">{current.month}월</span> 자격증 원서접수
          </>
        }
        description={`${current.month}월에 원서접수가 시작하는 정기 시험 ${current.rows.length}건입니다. 상시 시험은 등급별 페이지에서 확인하세요.`}
      />

      <section aria-label={`${current.month}월 원서접수 목록`} className="rounded-card bg-white p-3 sm:p-4">
        <RegistrationList rows={current.rows} />
      </section>

      <nav aria-label="다른 달" className="flex justify-between gap-3 text-sm font-semibold">
        {previous ? (
          <Link href={monthPagePath(year, previous)} className="press rounded-full bg-white px-4 py-2.5 hover:bg-canvas">
            ← {previous}월 원서접수
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={monthPagePath(year, next)} className="press rounded-full bg-white px-4 py-2.5 hover:bg-canvas">
            {next}월 원서접수 →
          </Link>
        ) : (
          <Link href={seasonPagePath(year)} className="press rounded-full bg-white px-4 py-2.5 hover:bg-canvas">
            {year}년 전체 일정 →
          </Link>
        )}
      </nav>

      <p className="text-xs text-sub">큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각과 응시자격은 큐넷 공고 원문을 확인하세요.</p>
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}
