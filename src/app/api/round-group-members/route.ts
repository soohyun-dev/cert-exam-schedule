import { getRoundGroupMembers } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

// 홈 회차 카드의 "외 N개 종목"을 펼칠 때만 받는 색인. 홈 HTML을 가볍게 두려고 따로 뺐다(빌드 때 한 번 만든다).
export const dynamic = "force-static";

export function GET() {
  return Response.json(getRoundGroupMembers(seoulYear(new Date())));
}
