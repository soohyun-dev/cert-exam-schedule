import Link from "next/link";
import { PeriodText } from "@/components/common/DateText";
import type { Period } from "@/lib/data/types";
import type { RoundGroup } from "@/lib/schedule/roundGroups";

interface RoundGroupCardProps {
  group: RoundGroup;
  kind: string;
  period: Period;
  /** 오른쪽 강조 문구 (예: "마감 D-3") */
  highlight: string;
  isUrgent?: boolean;
}

/** 같은 일정을 쓰는 종목 묶음 한 건 */
export function RoundGroupCard({ group, kind, period, highlight, isUrgent = false }: RoundGroupCardProps) {
  const others = group.qualificationCount - group.examples.length;
  return (
    <li className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800" data-testid="round-group">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{group.title}</p>
          <p className="font-semibold">{kind}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            <PeriodText period={period} />
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
            isUrgent
              ? "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
          }`}
        >
          {highlight}
        </span>
      </div>
      <ul className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        {group.examples.map((example) => (
          <li key={example.slug}>
            <Link
              href={`/exam/${example.slug}`}
              className="inline-block rounded-full bg-zinc-100 px-2.5 py-1 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
            >
              {example.name}
            </Link>
          </li>
        ))}
        {others > 0 && <li className="text-zinc-500 dark:text-zinc-400">외 {others}개 종목</li>}
      </ul>
    </li>
  );
}
