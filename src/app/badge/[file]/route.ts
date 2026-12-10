import { decodeSlug, getExamSchedule, getQualificationBySlug, getQualifications } from "@/lib/data/repository";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { headlineOf } from "@/lib/schedule/headline";
import { renderBadgeSvg } from "@/lib/seo/badge";

// 정적 내보내기: 전 종목 배지를 빌드 때 파일(/badge/종목.svg)로 만든다. 형식·캐시는 public/_headers
export const dynamic = "force-static";
export const dynamicParams = false;

const SVG_EXTENSION = ".svg";

export function generateStaticParams() {
  return getQualifications().map((q) => ({ file: `${q.slug}${SVG_EXTENSION}` }));
}

export async function GET(_request: Request, { params }: RouteContext<"/badge/[file]">) {
  const file = decodeSlug((await params).file);
  const qualification = file.endsWith(SVG_EXTENSION) ? getQualificationBySlug(file.slice(0, -SVG_EXTENSION.length)) : undefined;
  if (!qualification) return new Response("Not Found", { status: 404 });

  const now = new Date();
  const { years } = getExamSchedule(qualification.jmCd, seoulYear(now));
  const headline = headlineOf(years.flatMap((y) => y.rounds), toSeoulDate(now));
  return new Response(renderBadgeSvg({ qualificationName: qualification.name, headline }), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
