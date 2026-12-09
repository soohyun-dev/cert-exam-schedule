import { getCompareStats } from "@/lib/data/repository";

// 비교 페이지가 브라우저에서 받아 가는 종목별 통계 요약. 빌드 때 한 번 만든다.
export const dynamic = "force-static";

export function GET() {
  return Response.json(getCompareStats());
}
