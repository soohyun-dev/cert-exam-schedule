"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { categoryOf } from "@/lib/data/types";
import { useSearchIndex } from "@/lib/search/useSearchIndex";
import { EXEMPTION_SECTION_ID } from "./ExemptionCalculator";

/** 필기 합격한 종목을 고르면 그 종목 페이지의 면제 기간 계산으로 보낸다 (면제 규칙은 국가기술자격만이라 그 종목만 찾음) */
export function ExemptionFinder() {
  const router = useRouter();
  const index = useSearchIndex(true);
  const technicalItems = useMemo(() => (index.state === "ready" ? index.data.filter((item) => categoryOf(item.grade) === "T") : []), [index]);

  if (index.state !== "ready") return <div className="skeleton h-[54px] rounded-2xl" aria-hidden />;
  return <QualificationSearch variant="exemption" items={technicalItems} onSelect={(item) => router.push(`/exam/${item.slug}#${EXEMPTION_SECTION_ID}`)} />;
}
