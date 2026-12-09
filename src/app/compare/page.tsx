import { Suspense } from "react";
import { CompareBoard } from "@/components/compare/CompareBoard";
import { PageHeader } from "@/components/ui/headers";
import { getSearchItems } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "종목 비교 | 시험일정·응시자·합격률 한눈에",
  description: "국가기술자격 종목 2~3개의 다음 시험일정, 원서접수 기간, 응시자 수, 합격률을 나란히 비교하세요.",
  path: "/compare",
});

export default function ComparePage() {
  const searchItems = getSearchItems();
  return (
    <div className="animate-rise space-y-6">
      <PageHeader title="종목 비교" description="고민되는 종목을 최대 3개까지 나란히 놓고 일정과 합격률을 비교해 보세요." />
      {/* 고른 종목을 주소(?items=)에서 읽으므로 브라우저에서 그린다 */}
      <Suspense fallback={<div className="skeleton h-40 rounded-card" aria-hidden />}>
        <CompareBoard searchItems={searchItems} />
      </Suspense>
    </div>
  );
}
