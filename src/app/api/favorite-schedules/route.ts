import { getFavoriteScheduleIndex } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

// 즐겨찾기한 종목의 다음 일정을 브라우저에서 계산하기 위한 색인. 빌드 때 한 번 만든다(스냅샷이 바뀌면 재배포).
export const dynamic = "force-static";

export function GET() {
  return Response.json(getFavoriteScheduleIndex(seoulYear(new Date())));
}
