import { YearPlanSheet } from "@/components/plan/YearPlanSheet";
import { pageMetadata } from "@/lib/seo/metadata";

// 내 종목(브라우저 저장)으로 그리는 개인 페이지라 검색 결과에 내보내지 않는다
export const metadata = {
  ...pageMetadata({
    title: "내 연간 응시 계획표 | 인쇄·PDF",
    description: "즐겨찾기한 종목의 한 해 원서접수·시험·합격발표 일정을 한 장으로 모아 인쇄하거나 PDF로 저장하세요.",
    path: "/my/plan",
  }),
  robots: { index: false, follow: true },
};

export default function YearPlanPage() {
  return <YearPlanSheet />;
}
