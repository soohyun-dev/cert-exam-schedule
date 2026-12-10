import type { ExamRound } from "@/lib/data/types";
import { scheduleColumnsFor } from "./scheduleColumns";
import { roundStatusTimeline } from "@/lib/schedule/statusTimeline";
import { StatusBadge } from "./StatusBadge";
import { roundNameOf } from "@/lib/schedule/roundName";

/** 모바일용 회차 카드 목록 */
export function RoundCards({ rounds }: { rounds: ExamRound[] }) {
  const columns = scheduleColumnsFor(rounds);
  return (
    <ul className="space-y-3 md:hidden">
      {rounds.map((round) => (
        <li key={round.round} className="rounded-card bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-semibold">{roundNameOf(round.round)}</span>
            <StatusBadge timeline={roundStatusTimeline(round)} />
          </div>
          <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
            {columns.map((column) => (
              <div key={column.key} className="contents">
                <dt className="text-sub">{column.label}</dt>
                <dd className="num">{column.render(round)}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
