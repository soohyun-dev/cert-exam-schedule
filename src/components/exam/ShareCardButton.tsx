"use client";

import { CardImageButton } from "@/components/common/CardImageButton";
import type { DdayCardContent } from "@/lib/share/ddayCard";
import { SITE } from "@/lib/site";

/** 다음 일정 카드의 "D-day 카드 만들기" */
export function ShareCardButton({ content }: { content: Omit<DdayCardContent, "siteLabel" | "siteName"> }) {
  const draw = async () => {
    // 그리는 코드는 누를 때만 받는다
    const { drawDdayCard } = await import("@/lib/share/ddayCard");
    return drawDdayCard({ ...content, siteName: SITE.name, siteLabel: new URL(SITE.url).host });
  };
  return (
    <CardImageButton
      buttonLabel="D-day 카드 만들기"
      buttonClassName="text-sm font-semibold text-brand-strong hover:underline"
      title="D-day 카드"
      fileName={`${content.qualificationName}-${content.dday}.png`}
      imageAlt={`${content.qualificationName} ${content.label} ${content.dday} 카드`}
      shareTitle={`${content.qualificationName} ${content.dday}`}
      draw={draw}
    />
  );
}
