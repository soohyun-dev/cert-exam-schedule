import { alertItemsOf } from "@/lib/alerts/alertFeed";
import { decodeSlug, getCalendarEvents, getQualificationBySlug, getQualifications } from "@/lib/data/repository";
import { addDays, seoulYear, toSeoulDate } from "@/lib/schedule/date";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

// 앱 알림용 종목별 알림 목록. 설치한 앱(서비스 워커)이 구독한 종목 것만 하루 한 번쯤 받아 간다.
export const dynamicParams = false;

/** 늦게 깨어난 앱이 어제 알림까지는 띄울 수 있게 하루 앞부터 남긴다 */
const LATE_WAKE_DAYS = 1;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/api/alerts/[slug]">) {
  const qualification = getQualificationBySlug(decodeSlug((await params).slug));
  if (!qualification) return new Response("Not Found", { status: 404 });

  const now = new Date();
  const from = addDays(toSeoulDate(now), -LATE_WAKE_DAYS);
  return Response.json(alertItemsOf(getCalendarEvents(qualification, seoulYear(now)), from));
}
