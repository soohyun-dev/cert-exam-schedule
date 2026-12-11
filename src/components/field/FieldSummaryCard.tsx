import Link from "@/components/common/Link";
import { ChangeText } from "@/components/ranking/ChangeText";
import { examPagePath } from "@/lib/data/repository";
import type { FieldStatsSummary, PassRateExtreme } from "@/lib/field/summary";
import { formatCount, formatRate } from "@/lib/stats/format";

/** 분야 페이지 맨 위: 분야 전체 응시자(전년 대비)와 최종 합격률이 가장 높은·낮은 종목 */
export function FieldSummaryCard({ label, summary }: { label: string; summary: FieldStatsSummary }) {
  return (
    <section aria-label={`${label} 분야 ${summary.year}년 요약`} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="col-span-2 rounded-card bg-white p-5 sm:col-span-1">
        <p className="text-sm text-sub">{summary.year}년 분야 전체 응시자</p>
        <p className="num mt-1 flex items-baseline gap-2 text-2xl font-bold">
          {formatCount(summary.examinees)}
          {summary.comparable && <ChangeText current={summary.comparable.current} previous={summary.comparable.previous} />}
        </p>
      </div>
      {summary.highest && <ExtremeCard title="합격률 가장 높은" extreme={summary.highest} />}
      {summary.lowest && <ExtremeCard title="합격률 가장 낮은" extreme={summary.lowest} />}
    </section>
  );
}

function ExtremeCard({ title, extreme }: { title: string; extreme: PassRateExtreme }) {
  return (
    <Link href={examPagePath(extreme.slug)} className="press block min-w-0 rounded-card bg-white p-4 hover:bg-line sm:p-5">
      <p className="text-sm text-sub">
        {title}
        <span className="sr-only"> 종목(최종 합격률)</span>
      </p>
      <p className="mt-1 truncate font-bold">{extreme.name}</p>
      <p className="num text-sm text-brand-strong">{formatRate(extreme.rate)}</p>
    </Link>
  );
}
