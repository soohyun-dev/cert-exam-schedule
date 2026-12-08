import Link from "next/link";
import type { QualificationStats } from "@/lib/data/repository";
import { formatCount, formatRate } from "@/lib/stats/format";
import { passRate } from "@/lib/stats/ranking";
import type { YearCounts } from "@/lib/stats/types";
import { ChangeText } from "@/components/ranking/ChangeText";

/** 종목 상세: 작년 응시 현황, 응시자 순위, 최근 5년 추이 */
export function StatsSection({ name, stats }: { name: string; stats: QualificationStats }) {
  const previous = stats.history.find((h) => h.year === stats.year - 1);
  return (
    <section className="space-y-4" aria-labelledby="stats-heading">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="stats-heading" className="text-lg font-bold">
          {stats.year}년 응시 현황
        </h2>
        {stats.rank && (
          <Link href="/ranking" className="text-sm font-semibold text-emerald-700 hover:underline">
            응시자 전체 {stats.rank.overall}위 →
          </Link>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label="필기" counts={stats.written} previous={previous?.written ?? null} />
        <StatCard label="실기" counts={stats.practical} previous={previous?.practical ?? null} />
      </div>

      {stats.history.length > 1 && <HistoryTable name={name} history={stats.history} />}
    </section>
  );
}

function StatCard({ label, counts, previous }: { label: string; counts: YearCounts | null; previous: YearCounts | null }) {
  const hasData = counts !== null && counts.examinees > 0;
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <p className="text-sm text-zinc-500">{label} 응시자</p>
      {hasData ? (
        <>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums">{formatCount(counts.examinees)}</span>
            <ChangeText current={counts.examinees} previous={previous && previous.examinees > 0 ? previous.examinees : null} />
          </p>
          <p className="mt-2 text-sm text-zinc-600">
            합격 {formatCount(counts.passed)} · 합격률 <strong className="text-zinc-900">{formatRate(passRate(counts))}</strong>
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-zinc-500">시행하지 않았거나 집계가 없습니다.</p>
      )}
    </div>
  );
}

function HistoryTable({ name, history }: { name: string; history: QualificationStats["history"] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white px-4">
      <table className="w-full min-w-[28rem] text-sm">
        <caption className="sr-only">{name} 최근 연도별 응시자와 합격률</caption>
        <thead>
          <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
            <th scope="col" className="py-2 font-medium">연도</th>
            <th scope="col" className="py-2 text-right font-medium">필기 응시</th>
            <th scope="col" className="py-2 text-right font-medium">필기 합격률</th>
            <th scope="col" className="py-2 text-right font-medium">실기 응시</th>
            <th scope="col" className="py-2 text-right font-medium">실기 합격률</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 tabular-nums">
          {[...history].reverse().map(({ year, written, practical }) => (
            <tr key={year}>
              <th scope="row" className="py-2 text-left font-semibold">{year}</th>
              <td className="py-2 text-right">{written?.examinees ? formatCount(written.examinees) : "-"}</td>
              <td className="py-2 text-right">{formatRate(passRate(written))}</td>
              <td className="py-2 text-right">{practical?.examinees ? formatCount(practical.examinees) : "-"}</td>
              <td className="py-2 text-right">{formatRate(passRate(practical))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
