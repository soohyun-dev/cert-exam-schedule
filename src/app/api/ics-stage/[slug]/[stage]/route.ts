import { stagesOfEvents } from "@/lib/calendar/events";
import { buildIcs, calendarFileName } from "@/lib/calendar/ics";
import { decodeSlug, getCalendarEvents, getQualificationBySlug, getQualifications, getRefreshedAt } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

// 종목 × 단계(필기·실기, 1차·2차 …)별 구독 피드. 단계가 둘 이상인 종목만 만든다.
export const dynamicParams = false;

export function generateStaticParams() {
  const thisYear = seoulYear(new Date());
  return getQualifications().flatMap((qualification) => {
    const stages = stagesOfEvents(getCalendarEvents(qualification, thisYear));
    return stages.length > 1 ? stages.map((stage) => ({ slug: qualification.slug, stage })) : [];
  });
}

export async function GET(_request: Request, { params }: RouteContext<"/api/ics-stage/[slug]/[stage]">) {
  const { slug, stage: rawStage } = await params;
  const qualification = getQualificationBySlug(decodeSlug(slug));
  const stage = decodeSlug(rawStage);
  if (!qualification) return new Response("Not Found", { status: 404 });

  const events = getCalendarEvents(qualification, seoulYear(new Date())).filter((event) => event.stage === stage);
  const name = `${qualification.name} ${stage} 일정`;
  const ics = buildIcs(events, {
    name,
    description: `${qualification.name} ${stage} 원서접수·시험일·합격발표 (큐넷 공고 기준, 참고용)`,
    generatedAt: getRefreshedAt(),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(calendarFileName(`${qualification.name}-${stage}`))}`,
    },
  });
}
