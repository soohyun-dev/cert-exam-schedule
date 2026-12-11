"use client";

import { useMemo, useState } from "react";
import Link from "@/components/common/Link";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { categoryOf } from "@/lib/data/types";
import { useFavoriteSchedules } from "@/lib/favorites/useFavoriteSchedules";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { useSearchIndex } from "@/lib/search/useSearchIndex";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { EXEMPTION_SECTION_ID, ExemptionPicker } from "./ExemptionCalculator";

/**
 * 필기 합격한 종목을 고르면 그 자리에서 면제 기간을 계산하고, 자세히(알림·플래너)는 종목 페이지로.
 * 면제 규칙은 국가기술자격만이라 그 종목만 찾는다. 회차는 종목을 고른 뒤에만 일정 색인에서 받는다.
 */
export function ExemptionFinder() {
  const today = useSeoulToday();
  const index = useSearchIndex(true);
  const [picked, setPicked] = useState<SearchItem | null>(null);
  const schedules = useFavoriteSchedules(picked !== null);
  const technicalItems = useMemo(() => (index.state === "ready" ? index.data.filter((item) => categoryOf(item.grade) === "T") : []), [index]);

  if (index.state !== "ready") return <div className="skeleton h-[54px] rounded-2xl" aria-hidden />;
  return (
    <div className="space-y-5">
      <QualificationSearch variant="exemption" items={technicalItems} onSelect={setPicked} />
      {picked && (
        <div key={picked.slug} className="animate-step-in space-y-4 border-t border-line pt-5">
          {schedules.state === "ready" && today ? (
            <ExemptionPicker qualificationName={picked.name} rounds={schedules.roundsOf(picked.slug)} today={today} />
          ) : schedules.state === "error" ? (
            <p className="text-sm text-sub">일정을 불러오지 못했어요.</p>
          ) : (
            <div className="skeleton h-[96px] rounded-2xl" aria-hidden />
          )}
          <Link href={`/exam/${picked.slug}#${EXEMPTION_SECTION_ID}`} className="inline-block text-sm font-semibold text-brand-strong hover:underline">
            {picked.name} 페이지에서 실기 알림·플래너까지 보기 →
          </Link>
        </div>
      )}
    </div>
  );
}
