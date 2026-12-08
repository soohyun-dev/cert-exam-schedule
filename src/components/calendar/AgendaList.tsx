import Link from "next/link";
import { PeriodText } from "@/components/common/DateText";
import type { AgendaItem } from "@/lib/schedule/calendarView";
import { CATEGORY_LABELS, CATEGORY_TAG } from "./categoryStyles";

/** 일정 목록 (같은 일정 종목은 대표 종목 + 외 N개) */
export function AgendaList({ items, emptyMessage }: { items: AgendaItem[]; emptyMessage: string }) {
  if (items.length === 0) {
    return <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">{emptyMessage}</p>;
  }
  return (
    <ul className="divide-y divide-zinc-100 dark:divide-zinc-900" data-testid="agenda">
      {items.map(({ group, category, window }) => {
        const others = group.qualificationCount - group.examples.length;
        return (
          <li key={`${group.key}-${window.kind}`} className="flex gap-3 py-3">
            <span className={`h-fit w-16 shrink-0 rounded-md py-0.5 text-center text-xs font-semibold ${CATEGORY_TAG[category]}`}>
              {CATEGORY_LABELS[category]}
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-sm">
                <span className="font-semibold">{window.kind}</span>
                <span className="text-zinc-500 dark:text-zinc-400"> · </span>
                <PeriodText period={window.period} />
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{group.title}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-xs">
                {group.examples.map((example) => (
                  <Link key={example.slug} href={`/exam/${example.slug}`} className="inline-block py-1 text-zinc-700 hover:underline dark:text-zinc-300">
                    {example.name}
                  </Link>
                ))}
                {others > 0 && <span className="text-zinc-500 dark:text-zinc-400">외 {others}개</span>}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
