import { ALL_STAGES, eventsInScope, feedCalendarNameOf, feedFileNameOf, roundFeedScopes, type FeedScope } from "@/lib/calendar/feeds";
import { buildIcs } from "@/lib/calendar/ics";
import { decodeSlug, getCalendarEvents, getQualificationBySlug, getQualifications, getRefreshedAt } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

// 종목 × 회차 × 단계(또는 전체) 구독 피드. 회차가 둘 이상인 종목만 만든다 (lib/calendar/feeds.ts)
export const dynamicParams = false;

export function generateStaticParams() {
  const thisYear = seoulYear(new Date());
  return getQualifications().flatMap((qualification) =>
    roundFeedScopes(getCalendarEvents(qualification, thisYear)).map(({ roundKey, stage }) => ({ slug: qualification.slug, round: roundKey, stage })),
  );
}

export async function GET(_request: Request, { params }: RouteContext<"/api/ics-round/[slug]/[round]/[stage]">) {
  const { slug, round, stage } = await params;
  const qualification = getQualificationBySlug(decodeSlug(slug));
  if (!qualification) return new Response("Not Found", { status: 404 });

  const decodedStage = decodeSlug(stage);
  const scope: FeedScope = { roundKey: decodeSlug(round), stage: decodedStage === ALL_STAGES ? null : decodedStage };
  const name = feedCalendarNameOf(qualification.name, scope);
  const ics = buildIcs(eventsInScope(getCalendarEvents(qualification, seoulYear(new Date())), scope), {
    name,
    description: `${name}: 원서접수·시험일·합격발표 (큐넷 공고 기준, 참고용)`,
    generatedAt: getRefreshedAt(),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(feedFileNameOf(qualification.name, scope))}`,
    },
  });
}
