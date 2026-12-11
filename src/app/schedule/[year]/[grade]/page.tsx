import type { Metadata } from "next";
import Link from "@/components/common/Link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { SeasonGroupCard } from "@/components/season/SeasonGroupCard";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import { decodeSlug, examPagePath, getRefreshedAt, getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { GRADES, type Grade } from "@/lib/data/types";
import { formatShortPeriod } from "@/lib/schedule/date";
import { gradeTitleOf, isAnnounced, seasonPagePath, type GradeSeason } from "@/lib/schedule/season";
import { stagesOf } from "@/lib/schedule/stages";
import { breadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site";

// 연도(스냅샷의 올해·내년) × 등급을 빌드 때 모두 만든다. 다른 주소는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getSeasonYears().flatMap((year) => GRADES.map((grade) => ({ year: String(year), grade })));
}

interface GradePage {
  year: number;
  season: GradeSeason;
  /** 공고 전이면 참고로 보여 줄 전년도 일정 (스냅샷에 있을 때만) */
  previous: GradeSeason | null;
}

async function findGradePage(params: PageProps<"/schedule/[year]/[grade]">["params"]): Promise<GradePage | null> {
  const { year: rawYear, grade: rawGrade } = await params;
  const year = Number(rawYear);
  const grade = GRADES.find((g) => g === decodeSlug(rawGrade));
  const season = grade ? getYearSeason(year)?.grades.find((g) => g.grade === grade) : undefined;
  if (!grade || !season) return null;
  const previous = isAnnounced(season) ? null : (getYearSeason(year - 1)?.grades.find((g) => g.grade === grade) ?? null);
  return { year, season, previous };
}

/** 검색 결과 설명: 공고됐으면 첫 회차 원서접수, 아니면 공고 전 안내 */
function describe({ year, season, previous }: GradePage): string {
  const name = gradeTitleOf(season.grade);
  const firstGroup = season.groups[0];
  if (firstGroup) {
    const firstRegistration = stagesOf(firstGroup.round)[0]?.registrations[0];
    const registration = firstRegistration ? ` ${firstGroup.title} ${firstRegistration.label} ${formatShortPeriod(firstRegistration.period)}.` : "";
    return `${year}년 ${name} 정기 시험 ${season.groups.length}회.${registration} 회차별 원서접수·시험일·합격발표를 한눈에.`;
  }
  const reference = previous && isAnnounced(previous) ? ` ${year - 1}년 일정을 참고로 함께 보여 드립니다.` : "";
  return `${year}년 ${name} 시험일정은 큐넷 공고 후 자동으로 반영됩니다.${reference}`;
}

export async function generateMetadata({ params }: PageProps<"/schedule/[year]/[grade]">): Promise<Metadata> {
  const page = await findGradePage(params);
  if (!page) return {};
  return pageMetadata({
    title: `${page.year} ${gradeTitleOf(page.season.grade)} 시험일정 | 원서접수·시험일·합격발표`,
    description: describe(page),
    path: seasonPagePath(page.year, page.season.grade),
    hasOwnImage: true,
  });
}

export default async function GradeSchedulePage({ params }: PageProps<"/schedule/[year]/[grade]">) {
  const page = await findGradePage(params);
  if (!page) notFound();
  const { year, season, previous } = page;
  const name = gradeTitleOf(season.grade);
  const pageUrl = `${SITE.url}${seasonPagePath(year, season.grade)}`;

  return (
    <div className="animate-rise space-y-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: SITE.name, url: SITE.url },
          { name: `${year} 시험일정`, url: `${SITE.url}${seasonPagePath(year)}` },
          { name: `${year} ${name}`, url: pageUrl },
        ])}
      />
      <div className="space-y-3">
        <nav aria-label="breadcrumb" className="text-[13px] text-sub">
          <Link href={seasonPagePath(year)} className="hover:text-ink hover:underline">
            {year} 시험일정
          </Link>
          <span className="mx-1.5" aria-hidden>
            ›
          </span>
          {name}
        </nav>
        <PageHeader
          title={
            <>
              <span className="text-brand-strong">{year}</span> {name} 시험일정
            </>
          }
          description={describe(page)}
        />
        <GradeLinks year={year} current={season.grade} />
      </div>

      {isAnnounced(season) ? (
        <SeasonSections season={season} year={year} />
      ) : (
        <div className="space-y-6">
          <p className="rounded-card bg-info-soft p-5 text-sm leading-relaxed text-info">
            <strong>{year}년 {name} 일정은 아직 공고 전입니다.</strong> 큐넷이 공고하면 매일 확인해 다음 날 자동으로 반영합니다.
            {season.grade !== "전문자격" && " 국가기술자격은 보통 전년도 12월에 1년 일정을 한꺼번에 공고합니다."}
          </p>
          {previous && isAnnounced(previous) && (
            <div className="space-y-4">
              <SectionHeader
                title={`참고: ${year - 1}년 ${name} 일정`}
                description={`지난해 일정입니다. ${year}년 일정은 공고 후 달라질 수 있습니다.`}
              />
              <SeasonSections season={previous} year={year - 1} isReference />
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-sub">큐넷 공고 기준, 참고용입니다. 원서접수 마감 시각과 응시자격은 큐넷 공고 원문을 확인하세요.</p>
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}

function SeasonSections({ season, year, isReference = false }: { season: GradeSeason; year: number; isReference?: boolean }) {
  return (
    <>
      {season.groups.length > 0 && (
        <section className="space-y-3" aria-label={`${year}년 정기 시험`}>
          {!isReference && <SectionHeader title={`정기 시험 ${season.groups.length}회`} />}
          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {season.groups.map((group) => (
              <SeasonGroupCard key={group.key} group={group} showStatus={!isReference} />
            ))}
          </div>
        </section>
      )}
      {season.continuous.length > 0 && (
        <section className="space-y-3" aria-label={`${year}년 상시 시험`}>
          <SectionHeader
            title={`상시 시험 ${season.continuous.length}종목`}
            description="연중 수시로 시행해 회차가 많은 종목입니다. 회차별 일정은 종목 페이지에서 확인하세요."
          />
          <ul className="flex flex-wrap gap-2">
            {season.continuous.map((qualification) => (
              <li key={qualification.slug}>
                <Link
                  href={examPagePath(qualification.slug)}
                  className="press inline-block rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold shadow-[0_0_0_1px_var(--color-line)] hover:text-brand-strong"
                >
                  {qualification.name} <span className="font-normal text-sub">{qualification.roundCount}회</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function GradeLinks({ year, current }: { year: number; current: Grade }) {
  return (
    <nav aria-label="등급" className="flex flex-wrap gap-2">
      {GRADES.map((grade) => (
        <Link
          key={grade}
          href={seasonPagePath(year, grade)}
          aria-current={grade === current ? "page" : undefined}
          className={`press inline-block rounded-full px-3.5 py-1.5 text-sm font-semibold ${
            grade === current ? "bg-ink text-white" : "bg-white text-sub shadow-[0_0_0_1px_var(--color-line)] hover:text-ink"
          }`}
        >
          {gradeTitleOf(grade)}
        </Link>
      ))}
    </nav>
  );
}
