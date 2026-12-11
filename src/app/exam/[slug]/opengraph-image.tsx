import { searchYearOf } from "@/lib/seo/searchYear";
import type { IsoDate } from "@/lib/data/types";
import { decodeSlug, getExamSchedule, getQualificationBySlug, getQualifications, type YearSchedule } from "@/lib/data/repository";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { headlineOf } from "@/lib/schedule/headline";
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

  // 매일 새벽 배포하므로 빌드 날짜의 D-day가 그날 하루 맞다
  const now = new Date();
  const year = seoulYear(now);
  const { years } = getExamSchedule(qualification.jmCd, year);
  const today = toSeoulDate(now);
  const headline = headlineOf(years.flatMap((y) => y.rounds), today);
  return renderOgCard({
    eyebrow: qualification.grade,
    title: qualification.name,
    subtitle: headline ? `${headline.roundTitle} ${headline.label}` : scheduleSubtitleOf(years, year, today),
    badge: headline?.dday,
  });
}

/** 다가오는 일정이 없을 때: 올해 회차 수, 올해가 끝났고 내년이 공고 전이면 그렇다고 */
function scheduleSubtitleOf(years: YearSchedule[], year: number, today: IsoDate): string {
  const searchYear = searchYearOf(years, year, today);
  if (searchYear.isEstimate) return `${searchYear.year}년 일정 공고 전 · 예상 시기 참고`;
  const roundCount = years.find((y) => y.year === searchYear.year)?.rounds.length ?? 0;
  return roundCount > 0 ? `${searchYear.year}년 시험일정 · 총 ${roundCount}회` : `${searchYear.year}년 시험일정`;
}
