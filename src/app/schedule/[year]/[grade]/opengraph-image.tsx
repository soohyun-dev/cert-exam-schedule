import { decodeSlug, getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { GRADES } from "@/lib/data/types";
import { gradeTitleOf, isAnnounced, type GradeSeason } from "@/lib/schedule/season";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/seo/ogImage";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

export const alt = "등급별 시험일정";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export const dynamicParams = false;

export function generateStaticParams() {
  return getSeasonYears().flatMap((year) => GRADES.map((grade) => ({ year: String(year), grade })));
}

function subtitleOf(season: GradeSeason): string {
  if (!isAnnounced(season)) return "공고 전 · 공고되면 자동 반영";
  const regular = season.groups.length > 0 ? [`정기 ${season.groups.length}회`] : [];
  const continuous = season.continuous.length > 0 ? [`상시 ${season.continuous.length}종목`] : [];
  return [...regular, ...continuous, "원서접수·시험일·합격발표"].join(" · ");
}

export default async function Image({ params }: { params: Promise<{ year: string; grade: string }> }) {
  const { year: rawYear, grade: rawGrade } = await params;
  const year = Number(rawYear);
  const grade = GRADES.find((g) => g === decodeSlug(rawGrade));
  const season = grade ? getYearSeason(year)?.grades.find((g) => g.grade === grade) : undefined;
  if (!season) return new Response("Not Found", { status: 404 });

  return renderOgCard({
    eyebrow: season.grade === "전문자격" ? "국가전문자격" : "국가기술자격",
    title: `${year} ${gradeTitleOf(season.grade)} 시험일정`,
    subtitle: subtitleOf(season),
  });
}
