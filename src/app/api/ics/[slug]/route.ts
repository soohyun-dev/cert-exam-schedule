import { buildIcs, calendarFileName } from "@/lib/calendar/ics";
import { decodeSlug, getCalendarEvents, getQualificationBySlug, getQualifications, getRefreshedAt } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

// 종목별 iCal 구독 피드. 스냅샷으로 빌드 때 전 종목을 생성하고, 스냅샷이 갱신되면 재배포로 바뀐다.
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/api/ics/[slug]">) {
  const qualification = getQualificationBySlug(decodeSlug((await params).slug));
  if (!qualification) return new Response("Not Found", { status: 404 });

  const ics = buildIcs(getCalendarEvents(qualification, seoulYear(new Date())), {
    name: `${qualification.name} 시험일정`,
    description: `${qualification.name} 원서접수·시험일·합격발표 (큐넷 공고 기준, 참고용)`,
    generatedAt: getRefreshedAt(),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(calendarFileName(qualification.name))}`,
    },
  });
}
