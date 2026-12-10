import type { ExamRound } from "@/lib/data/types";
import { scheduleColumnsFor } from "./scheduleColumns";
import { roundStatusTimeline } from "@/lib/schedule/statusTimeline";
import { StatusBadge } from "./StatusBadge";
import { roundNameOf } from "@/lib/schedule/roundName";

/** 태블릿 이상용 회차 일정 표 */
export function RoundTable({ rounds }: { rounds: ExamRound[] }) {
  const columns = scheduleColumnsFor(rounds);
  return (
    <div className="hidden overflow-x-auto rounded-card bg-white px-5 py-1 md:block">
      <table className="w-full min-w-[48rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-sub">
            <th scope="col" className="py-3 pr-3 font-medium">
              회차
            </th>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-3 py-3 font-medium">
                {column.label}
              </th>
            ))}
            <th scope="col" className="py-3 pl-3 font-medium">
              상태
            </th>
          </tr>
        </thead>
        <tbody>
          {rounds.map((round) => (
            <tr key={round.round} className="border-b border-line align-top last:border-0" data-testid="round-row">
              <th scope="row" className="py-3 pr-3 text-left font-semibold whitespace-nowrap">
                {roundNameOf(round.round)}
              </th>
              {columns.map((column) => (
                <td key={column.key} className="num px-3 py-3.5 whitespace-nowrap">
                  {column.render(round)}
                </td>
              ))}
              <td className="py-3 pl-3">
                <StatusBadge timeline={roundStatusTimeline(round)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
