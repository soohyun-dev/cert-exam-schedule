import type { Metadata } from "next";
import Link from "@/components/common/Link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { RegistrationList } from "@/components/season/MonthlyRegistrations";
import { PageHeader } from "@/components/ui/headers";
import { getRefreshedAt, getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import { adjacentMonths, examEventsInMonth, monthPagePath, monthPagesOf, registrationsByMonth, seasonPagePath, type MonthEventRow } from "@/lib/schedule/season";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";

// 원서접수·시험·합격발표 중 하나라도 있는 달만 만든다 (monthPagesOf). 다른 주소는 404.
export const dynamicParams = false;

const NAV_BUTTON = "press rounded-full bg-white px-4 py-2.5 hover:bg-canvas";

function pageMonthsOf(year: number): number[] {
  const season = getYearSeason(year);
  return season ? monthPagesOf(season.groups, year) : [];
}

function eventsOf(year: number, month: number) {
  const season = getYearSeason(year);
  return season ? examEventsInMonth(season.groups, year, month) : { exams: [], passes: [] };
}

function registrationRowsOf(year: number, month: number) {
  const season = getYearSeason(year);
  return season ? (registrationsByMonth(season.groups, year).find((m) => m.month === month)?.rows ?? []) : [];
}

export function generateStaticParams() {
  return getSeasonYears().flatMap((year) => pageMonthsOf(year).map((month) => ({ year: String(year), month: String(month) })));
}

async function findMonth(params: PageProps<"/schedule/[year]/month/[month]">["params"]) {
  const { year: yearParam, month: monthParam } = await params;
  const year = Number(yearParam);
  const month = Number(monthParam);
  const months = pageMonthsOf(year);
  if (!months.includes(month)) return null;
  return { year, months, month, registrations: registrationRowsOf(year, month), ...eventsOf(year, month) };
}

/** "원서접수 3건·시험 5건·합격발표 2건" (0건은 뺀다) */
function countsText(registrations: number, exams: number, passes: number, separator: string): string {
  return [
    registrations > 0 ? `원서접수 ${registrations}건` : null,
    exams > 0 ? `시험 ${exams}건` : null,
    passes > 0 ? `합격발표 ${passes}건` : null,
  ]
    .filter((part): part is string => part !== null)
    .join(separator);
}

export async function generateMetadata({ params }: PageProps<"/schedule/[year]/month/[month]">): Promise<Metadata> {
  const found = await findMonth(params);
  if (!found) return {};
  const { year, month, registrations, exams, passes } = found;
  const groupNames = [...new Set(registrations.map((row) => row.groupLabel))].slice(0, 4).join("·");
  return pageMetadata({
    // 묶음 이름은 여러 종목이 붙어 길어지므로(호텔관리사·호텔경영사…) 제목엔 건수만, 이름은 설명에.
    // 수험생은 "12월 자격증 시험", "자격증 합격자 발표 일정"으로도 찾으므로 시험·발표 건수도 제목에
    title: `${year}년 ${month}월 자격증 시험일정 | ${countsText(registrations.length, exams.length, passes.length, "·")}`,
    description: `${year}년 ${month}월 국가기술자격·국가전문자격 ${countsText(registrations.length, exams.length, passes.length, ", ")}${groupNames ? `(${groupNames} 등)` : ""}을 한 페이지에 모았습니다.`,
    path: monthPagePath(year, month),
  });
}

export default async function MonthSchedulePage({ params }: PageProps<"/schedule/[year]/month/[month]">) {
  const found = await findMonth(params);
  if (!found) notFound();
  const { year, months, month, registrations, exams, passes } = found;
  const { previous, next } = adjacentMonths(months, month);
  const pageUrl = `${SITE.url}${monthPagePath(year, month)}`;

  return (
    <div className="animate-rise space-y-6">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: SITE.name, url: SITE.url },
          { name: `${year} 시험일정`, url: `${SITE.url}${seasonPagePath(year)}` },
          { name: `${month}월 시험일정`, url: pageUrl },
        ])}
      />
      <nav aria-label="경로" className="text-sm text-sub">
        <Link href={seasonPagePath(year)} className="hover:underline">
          {year} 시험일정
        </Link>{" "}
        › {month}월 시험일정
      </nav>
      <PageHeader
        title={
          <>
            {year}년 <span className="text-brand-strong">{month}월</span> 자격증 시험일정
          </>
        }
        description={`${month}월 정기 시험의 ${countsText(registrations.length, exams.length, passes.length, ", ")}입니다. 상시 시험은 등급별 페이지에서 확인하세요.`}
      />

      {registrations.length > 0 && (
        <section aria-labelledby="month-registrations" className="space-y-2">
          <h2 id="month-registrations" className="text-lg font-bold">
            {month}월 원서접수 <span className="text-brand-strong">{registrations.length}</span>
          </h2>
          <div className="rounded-card bg-white p-3 sm:p-4">
            <RegistrationList rows={registrations} />
          </div>
        </section>
      )}
      <MonthEventSection id="month-exams" title={`${month}월 시험`} rows={exams} formatWhen={(row) => formatShortPeriod(row.period)} />
      <MonthEventSection id="month-passes" title={`${month}월 합격자 발표`} rows={passes} formatWhen={(row) => formatShortDate(row.period.start)} />

      <nav aria-label="다른 달" className="flex justify-between gap-3 text-sm font-semibold">
        {previous ? (
          <Link href={monthPagePath(year, previous)} className={NAV_BUTTON}>
            ← {previous}월 시험일정
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={monthPagePath(year, next)} className={NAV_BUTTON}>
            {next}월 시험일정 →
          </Link>
        ) : (
          <Link href={seasonPagePath(year)} className={NAV_BUTTON}>
            {year}년 전체 일정 →
          </Link>
        )}
      </nav>

      <p className="text-xs text-sub">큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각과 응시자격은 큐넷 공고 원문을 확인하세요.</p>
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}

/** 그달의 시험·합격발표 목록 (서버에서 그림: 오늘 날짜에 따른 상태는 등급 페이지에서) */
function MonthEventSection({ id, title, rows, formatWhen }: { id: string; title: string; rows: MonthEventRow[]; formatWhen: (row: MonthEventRow) => string }) {
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="text-lg font-bold">
        {title} <span className="text-brand-strong">{rows.length}</span>
      </h2>
      <ul className="divide-y divide-line rounded-card bg-white px-5">
        {rows.map((row) => (
          <li key={row.key}>
            <Link href={row.href} className="flex items-baseline justify-between gap-3 py-3 hover:underline">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{row.groupLabel}</span>
                <span className="text-sm text-sub">{row.title}</span>
              </span>
              <span className="num shrink-0 text-sm">{formatWhen(row)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
