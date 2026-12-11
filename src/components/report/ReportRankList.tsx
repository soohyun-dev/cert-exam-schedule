import type { CSSProperties } from "react";
import Link from "@/components/common/Link";
import { SectionHeader } from "@/components/ui/headers";
import { formatCount, formatRate } from "@/lib/stats/format";
import type { ReportEntry } from "@/lib/stats/report";

const TONE = {
  up: { bar: "bg-bad/70", text: "text-bad" },
  down: { bar: "bg-info/70", text: "text-info" },
  neutral: { bar: "bg-brand", text: "text-brand-strong" },
} as const;

interface ReportRankListProps {
  id: string;
  title: string;
  description: string;
  entries: ReportEntry[];
  tone: keyof typeof TONE;
  /** 비율 옆 인원 설명. 예: "응시", "접수" */
  countLabel: string;
}

/** 리포트의 순위 하나: 막대는 1위 대비 길이로 차오르고, 줄은 차례로 나타난다 */
export function ReportRankList({ id, title, description, entries, tone, countLabel }: ReportRankListProps) {
  const maxRate = Math.max(...entries.map((entry) => Math.abs(entry.rate)), Number.EPSILON);
  const style = TONE[tone];
  return (
    <section className="space-y-4" aria-labelledby={id}>
      <SectionHeader id={id} title={title} description={description} />
      <ol className="space-y-1 rounded-card bg-white p-3 sm:p-4">
        {entries.map((entry, index) => (
          <li key={entry.slug} className="stagger rounded-xl px-2 py-2.5" style={{ "--i": index } as CSSProperties}>
            <div className="flex items-baseline gap-3">
              <span className="num w-5 shrink-0 text-sm font-bold text-sub">{index + 1}</span>
              <Link href={`/exam/${entry.slug}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                {entry.name}
              </Link>
              <span className={`num shrink-0 font-bold ${style.text}`}>
                {tone === "neutral" ? "" : entry.rate > 0 ? "+" : "−"}
                {formatRate(Math.abs(entry.rate))}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-3 pl-8">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas" aria-hidden>
                <span
                  className={`block h-full origin-left animate-[grow-x_0.9s_cubic-bezier(0.16,1,0.3,1)_both] rounded-full ${style.bar}`}
                  style={{ width: `${(Math.abs(entry.rate) / maxRate) * 100}%`, animationDelay: `${index * 50}ms` }}
                />
              </div>
              <span className="num shrink-0 text-xs text-sub">
                {entry.basis} {countLabel} {formatCount(entry.count)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
