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
    <li className="flex flex-col rounded-card bg-white p-5" data-testid="round-group">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-sub">{group.title}</p>
          <p className="mt-0.5 text-[17px] font-bold">{kind}</p>
          <p className="num text-sm text-sub">
            <PeriodText period={period} />
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
            isUrgent
              ? "bg-bad-soft text-bad"
              : "bg-brand-soft text-brand-strong"
          }`}
        >
          {highlight}
        </span>
      </div>
      <ul className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
        {group.examples.map((example) => (
          <li key={example.slug}>
            <Link
              href={`/exam/${example.slug}`}
              className="press inline-block rounded-full bg-canvas px-2.5 py-1 font-medium hover:bg-line"
            >
              {example.name}
            </Link>
          </li>
        ))}
        {others > 0 && <li className="text-sub">외 {others}개 종목</li>}
      </ul>
    </li>
  );
}
