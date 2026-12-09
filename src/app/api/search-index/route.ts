import { getSearchItems } from "@/lib/data/repository";

// 검색창·사이드바 전체 종목이 브라우저에서 받아 가는 종목 색인. 빌드 때 한 번 만든다.
// (모든 페이지에 600여 종목을 넣으면 페이지마다 수백 KB가 되어 배포 용량이 커짐)
export const dynamic = "force-static";

export function GET() {
  return Response.json(getSearchItems());
}
