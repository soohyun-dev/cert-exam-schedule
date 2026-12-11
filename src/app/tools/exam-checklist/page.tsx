import { ExamDayChecklist } from "@/components/checklist/ExamDayChecklist";
import { PageHeader } from "@/components/ui/headers";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "자격증 시험 전날 체크리스트 | 신분증·공학용계산기·필기구·입실시간",
  description: "국가기술자격 시험 전날 확인할 것: 공단 인정 신분증, 허용된 공학용계산기, 검은색 필기구, 입실 시간, 시험장 위치. 큐넷 공고 기준.",
  path: "/tools/exam-checklist",
});

export default function ExamChecklistPage() {
  return (
    <div className="animate-rise mx-auto max-w-2xl space-y-6">
      <PageHeader title="시험 전날 체크리스트" description="국가기술자격 시험에 공통으로 필요한 것만 모았어요." />
      <ExamDayChecklist />
    </div>
  );
}
