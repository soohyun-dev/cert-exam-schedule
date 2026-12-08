import type { ExamRound } from "@/lib/data/types";
import { SCHEDULE_COLUMNS } from "./scheduleColumns";
import { StatusBadge } from "./StatusBadge";

/** 태블릿 이상용 회차 일정 표 */
export function RoundTable({ rounds }: { rounds: ExamRound[] }) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[48rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500 dark:text-zinc-400 dark:border-zinc-800">
            <th scope="col" className="py-2 pr-3 font-medium">
              회차
            </th>
            {SCHEDULE_COLUMNS.map((column) => (
              <th key={column.key} scope="col" className="px-3 py-2 font-medium">
                {column.label}
              </th>
            ))}
            <th scope="col" className="py-2 pl-3 font-medium">
              상태
            </th>
          </tr>
        </thead>
        <tbody>
          {rounds.map((round) => (
            <tr key={round.round} className="border-b border-zinc-100 align-top dark:border-zinc-900" data-testid="round-row">
              <th scope="row" className="py-3 pr-3 text-left font-semibold whitespace-nowrap">
                제{round.round}회
              </th>
              {SCHEDULE_COLUMNS.map((column) => (
                <td key={column.key} className="px-3 py-3 whitespace-nowrap">
                  {column.render(round)}
                </td>
              ))}
              <td className="py-3 pl-3">
                <StatusBadge round={round} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
