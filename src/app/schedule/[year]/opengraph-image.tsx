import { getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/seo/ogImage";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

export const alt = "연도별 자격증 시험일정";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export const dynamicParams = false;

export function generateStaticParams() {
  return getSeasonYears().map((year) => ({ year: String(year) }));
}

export default async function Image({ params }: { params: Promise<{ year: string }> }) {
  const season = getYearSeason(Number((await params).year));
  if (!season) return new Response("Not Found", { status: 404 });

  return renderOgCard({
    eyebrow: "국가기술자격 · 국가전문자격",
    title: `${season.year} 자격증 시험일정`,
    subtitle: "등급별 정기 시험 · 월별 원서접수",
  });
}
