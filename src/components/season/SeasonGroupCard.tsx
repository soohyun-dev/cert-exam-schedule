import Link from "@/components/common/Link";
import { StatusBadge } from "@/components/exam/StatusBadge";
import { examPagePath } from "@/lib/data/repository";
import { formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import type { RoundGroup } from "@/lib/schedule/roundGroups";
import { stagesOf } from "@/lib/schedule/stages";
import { compactTimeline, roundStatusTimeline } from "@/lib/schedule/statusTimeline";

/** 연도·등급 페이지의 회차 묶음 하나: 단계별 원서접수·시험·발표와 해당 종목 */
export function SeasonGroupCard({ group, showStatus = true }: { group: RoundGroup; showStatus?: boolean }) {
  return (
    <article className="space-y-3 rounded-card bg-white p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{group.title}</h3>
        {showStatus && <StatusBadge timeline={compactTimeline(roundStatusTimeline(group.round))} />}
      </header>
      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">단계</th>
            <th scope="col">원서접수·시험·합격발표</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {stagesOf(group.round).map((stage) => (
            <tr key={stage.label} className="align-top">
              <th scope="row" className="w-14 py-2 text-left font-semibold">
                {stage.label}
              </th>
              <td className="num py-2 text-sub">
                {stage.registrations.map((r) => (
                  <p key={r.uidKey}>
                    {r.isExtra ? "추가접수 " : "접수 "}
                    <span className="text-ink">{formatShortPeriod(r.period)}</span>
                  </p>
                ))}
                {stage.exam && (
                  <p>
                    시험 <span className="text-ink">{formatShortPeriod(stage.exam)}</span>
                  </p>
                )}
                {stage.pass && (
                  <p>
                    발표 <span className="text-ink">{formatShortDate(stage.pass)}</span>
                  </p>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-sub">
        {group.qualificationCount}개 종목 ·{" "}
        {group.examples.map((example, index) => (
          <span key={example.slug}>
            {index > 0 && ", "}
            <Link href={examPagePath(example.slug)} className="hover:text-ink hover:underline">
              {example.name}
            </Link>
          </span>
        ))}
        {group.qualificationCount > group.examples.length && " 등"}
      </p>
    </article>
  );
}
