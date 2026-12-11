import type { RegionCounts } from "@/lib/regions/regions";
import { formatCount } from "@/lib/stats/format";

/** 종목 페이지 무게 때문에 상위 몇 곳만 (3차 기획안: 상위 5개 지역) */
export const TOP_REGION_COUNT = 5;
const PERCENT = 100;

/** 거주지별 접수자: 한 해 모든 회차를 더한 접수 인원(응시 아님), 상위 지역 막대 */
export function RegionCountsCard({ year, counts }: { year: number; counts: RegionCounts }) {
  const top = counts.regions.slice(0, TOP_REGION_COUNT);
  const max = top[0]?.[1] ?? 0;
  if (max === 0) return null;
  return (
    <div className="space-y-3 rounded-card bg-white p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold">{year}년 거주지별 접수자</h3>
        <p className="num text-xs text-sub">전체 {formatCount(counts.total)}</p>
      </div>
      <ol className="space-y-2">
        {top.map(([region, count]) => (
          <li key={region} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
            <span className="font-semibold">{region}</span>
            <span className="h-2 rounded-full bg-canvas">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${(count / max) * PERCENT}%` }} />
            </span>
            <span className="num text-sub">{formatCount(count)}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-sub">한 해 모든 회차·단계의 원서접수 인원을 접수자 거주지(시·도)별로 더한 값이에요. 한국산업인력공단 거주지별 접수 현황.</p>
    </div>
  );
}
