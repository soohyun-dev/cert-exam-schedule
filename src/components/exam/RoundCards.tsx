import type { ExamRound } from "@/lib/data/types";
import { SCHEDULE_COLUMNS } from "./scheduleColumns";
import { StatusBadge } from "./StatusBadge";

/** 모바일용 회차 카드 목록 */
export function RoundCards({ rounds }: { rounds: ExamRound[] }) {
  return (
    <ul className="space-y-3 md:hidden">
      {rounds.map((round) => (
        <li key={round.round} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-semibold">제{round.round}회</span>
            <StatusBadge round={round} />
          </div>
          <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 text-sm">
            {SCHEDULE_COLUMNS.map((column) => (
              <div key={column.key} className="contents">
                <dt className="text-zinc-500 dark:text-zinc-400">{column.label}</dt>
                <dd>{column.render(round)}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
