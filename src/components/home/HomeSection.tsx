"use client";

import { useState, type ReactNode } from "react";

const INITIAL_VISIBLE = 6;

interface HomeSectionProps {
  title: string;
  description: string;
  emptyMessage: string;
  /** 렌더링된 카드들 */
  items: ReactNode[];
}

/** 메인의 일정 목록 한 섹션. 많으면 처음엔 일부만 보여준다 */
export function HomeSection({ title, description, emptyMessage, items }: HomeSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const visible = isExpanded ? items : items.slice(0, INITIAL_VISIBLE);
  const hiddenCount = items.length - visible.length;

  return (
    <section className="space-y-3" aria-label={title}>
      <div>
        <h2 className="text-lg font-bold">
          {title} {items.length > 0 && <span className="text-emerald-600 dark:text-emerald-400">{items.length}</span>}
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
      </div>
      {items.length === 0 ? (
        <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">{emptyMessage}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">{visible}</ul>
      )}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="w-full rounded-xl border border-zinc-200 py-2.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
        >
          {hiddenCount}개 더 보기
        </button>
      )}
    </section>
  );
}
