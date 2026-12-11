import { Suspense } from "react";
import { FinderFlow } from "@/components/finder/FinderFlow";
import { FinderSkeleton } from "@/components/finder/FinderSkeleton";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "내 시험 일정 찾기 | 자격증 준비 기간에 맞는 회차 추천",
  description: "준비할 자격증과 시험 시기, 준비 기간을 고르면 올해 볼 수 있는 회차와 원서접수·시험 일정을 골라 드려요.",
  path: "/finder",
});

export default function FinderPage() {
  return (
    <div className="pt-2">
      <h1 className="sr-only">내 시험 일정 찾기</h1>
      {/* 미리 고른 종목(?exam=)을 주소에서 읽으므로 브라우저에서 그린다 */}
      <Suspense fallback={<FinderSkeleton />}>
        <FinderFlow />
      </Suspense>
    </div>
  );
}
