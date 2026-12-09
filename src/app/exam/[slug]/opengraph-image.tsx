import { decodeSlug, getExamSchedule, getQualificationBySlug, getQualifications } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/seo/ogImage";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

export const alt = "종목 시험일정";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

// 페이지처럼 전 종목을 빌드 때 생성한다 (서버리스 런타임에서 폰트 파일을 읽지 않게)
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const qualification = getQualificationBySlug(decodeSlug((await params).slug));
  if (!qualification) return new Response("Not Found", { status: 404 });

  const year = seoulYear(new Date());
  const roundCount = getExamSchedule(qualification.jmCd, year).years.find((y) => y.year === year)?.rounds.length ?? 0;
  return renderOgCard({
    eyebrow: qualification.grade,
    title: qualification.name,
    subtitle: roundCount > 0 ? `${year}년 시험일정 · 총 ${roundCount}회` : `${year}년 시험일정`,
  });
}
