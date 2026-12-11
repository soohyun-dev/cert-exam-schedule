import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/common/Link";
import { PosterActions } from "@/components/poster/PosterActions";
import { PosterPreview } from "@/components/poster/PosterPreview";
import { PageHeader } from "@/components/ui/headers";
import { getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { POSTER_BAR_LABEL, posterFileName, posterImagePath, posterPagePath, posterSections, type PosterSection } from "@/lib/poster/poster";
import { formatShortPeriod } from "@/lib/schedule/date";
import { roughPeriod } from "@/lib/schedule/estimate";
import { seasonPagePath } from "@/lib/schedule/season";
import { pageMetadata } from "@/lib/seo/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return getSeasonYears().map((year) => ({ year: String(year) }));
}

export async function generateMetadata({ params }: PageProps<"/schedule/[year]/poster">): Promise<Metadata> {
  const year = Number((await params).year);
  return pageMetadata({
    title: `${year} 자격증 시험일정 한 장 정리 | 이미지·PDF 저장`,
    description: `${year}년 기술사·기능장·기사·산업기사·기능사 정기시험의 원서접수·필기·실기 일정을 한 장 이미지로 정리했습니다. 저장·인쇄·공유하세요.`,
    path: posterPagePath(year),
  });
}

export default async function PosterPage({ params }: PageProps<"/schedule/[year]/poster">) {
  const year = Number((await params).year);
  const season = getYearSeason(year);
  if (!season) notFound();
  const sections = posterSections(season, getYearSeason(year - 1));
  const title = `${year} 자격증 시험일정 한 장 정리`;
  const otherYears = getSeasonYears().filter((other) => other !== year);

  return (
    <div className="animate-rise space-y-8">
      <div className="print:hidden">
        <PageHeader back={{ href: seasonPagePath(year), label: `${year} 시험일정` }} eyebrow="이미지 · PDF" title={title} description="정기시험 접수·시험 시기를 한 장으로. 저장해 두거나 단톡방·게시판에 공유하세요." />
      </div>
      <PosterPreview src={posterImagePath(year)} alt={`${year} 국가기술자격 정기시험 원서접수·필기·실기 일정표`} />
      <PosterActions imagePath={posterImagePath(year)} fileName={posterFileName(year)} title={title} />
      <PosterText sections={sections} />
      <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold text-brand-strong print:hidden">
        <Link href={seasonPagePath(year)}>{year} 시험일정 자세히 →</Link>
        {otherYears.map((other) => (
          <Link key={other} href={posterPagePath(other)}>
            {other} 한 장 정리
          </Link>
        ))}
        <Link href="/kit">학원·기관 홈페이지 위젯 →</Link>
      </nav>
    </div>
  );
}

/** 이미지 내용을 글로: 화면 읽기 프로그램과 검색엔진, 날짜를 정확히 보고 싶은 사람용 (접어 둠) */
function PosterText({ sections }: { sections: PosterSection[] }) {
  return (
    <details className="mx-auto max-w-[540px] rounded-card bg-white p-5 text-sm print:hidden">
      <summary className="font-semibold">글로 보기</summary>
      <div className="mt-4 space-y-5">
        {sections.map((section) => (
          <section key={section.label}>
            <h2 className="font-bold">
              {section.label} {section.isEstimated && <span className="text-xs font-semibold text-warn">예상 (공고 전, 직전 해 기준)</span>}
            </h2>
            <ul className="mt-2 space-y-2">
              {section.rows.map((row) => (
                <li key={row.key}>
                  <p className="font-semibold">{row.roundName}</p>
                  <p className="num text-sub">
                    {row.bars.map((bar) => `${POSTER_BAR_LABEL[bar.kind]} ${section.isEstimated ? roughPeriod(bar.period) : formatShortPeriod(bar.period)}`).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  );
}
