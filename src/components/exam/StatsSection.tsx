import { EXAM_SECTION_IDS, SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import { PassRateBandPill } from "@/components/common/PassRateBandPill";
import { passRateBandNote } from "@/lib/stats/passRateBand";
import Link from "@/components/common/Link";
import type { QualificationStats } from "@/lib/data/repository";
import { formatCount, formatRate } from "@/lib/stats/format";
import { passRate } from "@/lib/stats/ranking";
import type { YearCounts } from "@/lib/stats/types";
import { ChangeText } from "@/components/ranking/ChangeText";
import { buildTrend } from "@/lib/stats/trend";
import { TrendCharts } from "./TrendCharts";
import { RegionCountsCard } from "./RegionCountsCard";
import { acquisitionSummary, agePagePath, withSubjectParticle } from "@/lib/acquisitions/ageRanking";
import type { RegionCounts } from "@/lib/regions/regions";

/** 종목 상세: 작년 응시 현황, 응시자 순위, 최근 5년 추이 */
export function StatsSection({
  name,
  stats,
  regions,
  acquirers,
}: {
  name: string;
  stats: QualificationStats;
  regions: { year: number; counts: RegionCounts } | null;
  acquirers: { period: string; summary: NonNullable<ReturnType<typeof acquisitionSummary>> } | null;
}) {
  const previous = stats.history.find((h) => h.year === stats.year - 1);
  return (
    <section id={EXAM_SECTION_IDS.stats} className={`space-y-4 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="stats-heading">
      {/* 좁은 화면은 제목 아래로 순위 링크를 내려 제목이 두 줄로 찌그러지지 않게 */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 id="stats-heading" className="text-lg font-bold">
          {stats.year}년 응시 현황
        </h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {stats.rank && (
            <Link href="/ranking/popular" className="text-sm font-semibold text-brand-strong hover:underline">
              응시자 전체 {stats.rank.overall}위 →
            </Link>
          )}
          {stats.passRateBand && <PassRateBandPill band={stats.passRateBand} note={passRateBandNote(stats.year)} />}
          {stats.difficultyRank && (
            <Link href="/ranking/hardest" className="text-sm font-semibold text-brand-strong hover:underline">
              합격률 낮은 순 {stats.difficultyRank.overall}위 / {stats.difficultyRank.total}개 →
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label="필기" counts={stats.written} previous={previous?.written ?? null} />
        <StatCard label="실기" counts={stats.practical} previous={previous?.practical ?? null} />
      </div>

      {regions && <RegionCountsCard year={regions.year} counts={regions.counts} />}
      {acquirers && (
        <p className="text-sm text-sub">
          {acquirers.period} 취득자는 {withSubjectParticle(acquirers.summary.topAge)} {formatRate(acquirers.summary.topShare)}로 가장 많아요.{" "}
          <Link href={agePagePath(acquirers.summary.topAge)} className="font-semibold text-brand-strong hover:underline">
            {withSubjectParticle(acquirers.summary.topAge)} 많이 딴 자격증 →
          </Link>
        </p>
      )}

      {stats.history.length > 1 && (
        <>
          <TrendCharts trend={buildTrend(stats.history)} />
          <HistoryTable name={name} history={stats.history} />
        </>
      )}
    </section>
  );
}

function StatCard({ label, counts, previous }: { label: string; counts: YearCounts | null; previous: YearCounts | null }) {
  const hasData = counts !== null && counts.examinees > 0;
  return (
    <div className="rounded-card bg-white p-5">
      <p className="text-sm text-sub">{label} 응시자</p>
      {hasData ? (
        <>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums">{formatCount(counts.examinees)}</span>
            <ChangeText current={counts.examinees} previous={previous && previous.examinees > 0 ? previous.examinees : null} />
          </p>
          <p className="mt-2 text-sm text-sub">
            합격 {formatCount(counts.passed)} · 합격률 <strong className="text-ink">{formatRate(passRate(counts))}</strong>
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-sub">시행하지 않았거나 집계가 없습니다.</p>
      )}
    </div>
  );
}

function HistoryTable({ name, history }: { name: string; history: QualificationStats["history"] }) {
  return (
    <div className="overflow-x-auto rounded-card bg-white px-4">
      <table className="w-full min-w-[28rem] text-sm">
        <caption className="sr-only">{name} 최근 연도별 응시자와 합격률</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-sub">
            <th scope="col" className="py-2 font-medium">연도</th>
            <th scope="col" className="py-2 text-right font-medium">필기 응시</th>
            <th scope="col" className="py-2 text-right font-medium">필기 합격률</th>
            <th scope="col" className="py-2 text-right font-medium">실기 응시</th>
            <th scope="col" className="py-2 text-right font-medium">실기 합격률</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line tabular-nums">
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
