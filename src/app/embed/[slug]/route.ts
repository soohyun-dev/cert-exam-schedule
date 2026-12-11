import { decodeSlug, getExamSchedule, getQualificationBySlug, getQualifications, getYearRounds } from "@/lib/data/repository";
import type { ExamRound } from "@/lib/data/types";
import { renderWidgetHtml, widgetEstimate, widgetRounds } from "@/lib/embed/widget";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";

// 정적 내보내기: 전 종목 위젯을 빌드 때 HTML 파일로 만든다. 확장자가 없어 형식·캐시는 public/_headers
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

/** 남은 회차가 없을 때: 회차가 있는 마지막 해의 다음 해를 그 해 회차로 예상 (올해 회차가 없으면 작년 기준으로 올해) */
function nextYearEstimate(jmCd: string, rounds: ExamRound[], year: number) {
  const lastYear = Math.max(...rounds.map((round) => round.year));
  if (Number.isFinite(lastYear)) return widgetEstimate(rounds.filter((round) => round.year === lastYear), lastYear + 1);
  return widgetEstimate(getYearRounds(jmCd, year - 1), year);
}

export async function GET(_request: Request, { params }: RouteContext<"/embed/[slug]">) {
  const qualification = getQualificationBySlug(decodeSlug((await params).slug));
  if (!qualification) return new Response("Not Found", { status: 404 });

  const now = new Date();
  const today = toSeoulDate(now);
  const year = seoulYear(now);
  const rounds = getExamSchedule(qualification.jmCd, year).years.flatMap((y) => y.rounds);
  const remaining = widgetRounds(rounds, today);
  const estimate = remaining.length > 0 ? null : nextYearEstimate(qualification.jmCd, rounds, year);
  const html = renderWidgetHtml({ name: qualification.name, slug: qualification.slug, rounds: remaining, estimate, today });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
