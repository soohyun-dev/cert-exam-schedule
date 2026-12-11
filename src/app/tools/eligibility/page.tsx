import { Suspense } from "react";
import { EligibilityCheck } from "@/components/eligibility/EligibilityCheck";
import { PageHeader } from "@/components/ui/headers";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "자격증 응시자격 자가진단 | 기사·산업기사·기능장·기술사 응시자격",
  description: "보유 자격, 학력, 경력을 고르면 기사·산업기사·기능장·기술사 응시자격에 해당하는 조항을 국가기술자격법 시행령 기준으로 알려 드려요. 기능사는 제한 없음.",
  path: "/tools/eligibility",
});

export default function EligibilityPage() {
  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-6">
      <PageHeader title="응시자격 자가진단" description="몇 가지만 고르면, 응시할 수 있는 조항과 큐넷에서 확인할 것을 알려 드려요." />
      {/* 미리 고른 등급(?grade=)을 주소에서 읽으므로 브라우저에서 그린다 */}
      <Suspense fallback={<div className="skeleton h-[124px] rounded-card" aria-hidden />}>
        <EligibilityCheck />
      </Suspense>
    </div>
  );
}
