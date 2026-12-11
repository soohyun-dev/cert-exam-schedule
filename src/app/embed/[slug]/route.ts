import { decodeSlug, getExamSchedule, getQualificationBySlug, getQualifications } from "@/lib/data/repository";
import { renderWidgetHtml, widgetRounds } from "@/lib/embed/widget";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";

// 정적 내보내기: 전 종목 위젯을 빌드 때 HTML 파일로 만든다. 확장자가 없어 형식·캐시는 public/_headers
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/embed/[slug]">) {
  const qualification = getQualificationBySlug(decodeSlug((await params).slug));
  if (!qualification) return new Response("Not Found", { status: 404 });

  const now = new Date();
  const today = toSeoulDate(now);
  const rounds = getExamSchedule(qualification.jmCd, seoulYear(now)).years.flatMap((y) => y.rounds);
  const html = renderWidgetHtml({ name: qualification.name, slug: qualification.slug, rounds: widgetRounds(rounds, today), today });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
