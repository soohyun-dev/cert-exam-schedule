"use client";

import { useState, type ReactNode } from "react";
import { SectionHeader } from "@/components/ui/headers";

/** 처음 보여줄 카드 수. 넓은 화면의 4열에도 두 줄이 차도록 8 */
const INITIAL_VISIBLE = 8;

interface HomeSectionProps {
  /** 요약 타일에서 이동해 올 앵커 */
  id: string;
  title: string;
  description: string;
  emptyMessage: string;
  /** 렌더링된 카드들 */
  items: ReactNode[];
}

/** 메인의 일정 목록 한 섹션. 많으면 처음엔 일부만 보여준다 */
export function HomeSection({ id, title, description, emptyMessage, items }: HomeSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const visible = isExpanded ? items : items.slice(0, INITIAL_VISIBLE);
  const hiddenCount = items.length - visible.length;

  return (
    <section id={id} className="scroll-mt-20 space-y-4" aria-label={title}>
      <SectionHeader
        title={
          <>
            {title} {items.length > 0 && <span className="text-brand-strong">{items.length}</span>}
          </>
        }
        description={description}
      />
      {items.length === 0 ? (
        <p className="rounded-card bg-white p-5 text-sm text-sub">{emptyMessage}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{visible}</ul>
      )}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="w-full rounded-card bg-white py-3 text-sm font-semibold text-sub hover:text-ink"
        >
          {hiddenCount}개 더 보기
        </button>
      )}
    </section>
  );
}
