import type { ExamRound } from "@/lib/data/types";
import { scheduleColumnsFor } from "./scheduleColumns";
import { compactTimeline, roundStatusTimeline } from "@/lib/schedule/statusTimeline";
import { StatusBadge } from "./StatusBadge";
import { roundNameOf } from "@/lib/schedule/roundName";

/*
 * 회차 일정: 표 하나를 그리고 화면 크기에 따라 모양만 바꾼다.
 * 태블릿 이상은 표, 모바일은 회차마다 카드(위: 회차 이름·상태, 아래: 항목 이름·날짜 두 칸).
 * 예전엔 카드 목록과 표를 따로 그려 상태 배지 데이터까지 페이지에 두 번 실렸다(상시 시험 종목은 수 KB).
 * 모바일의 항목 이름은 셀의 data-label을 ::before로 보여 준다(화면 읽기 프로그램은 표 머리글로 읽음).
 */
const MOBILE_ROW = "max-md:grid max-md:grid-cols-[6.5rem_1fr] max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-card max-md:bg-white max-md:p-5";
const MOBILE_CELL = "max-md:col-span-2 max-md:grid max-md:grid-cols-subgrid max-md:p-0 max-md:before:text-sub max-md:before:content-[attr(data-label)]";

export function RoundTable({ rounds }: { rounds: ExamRound[] }) {
  const columns = scheduleColumnsFor(rounds);
  return (
    <div className="md:overflow-x-auto md:rounded-card md:bg-white md:px-5 md:py-1">
      <table className="w-full border-collapse text-sm max-md:block md:min-w-[48rem]">
        <thead className="max-md:hidden">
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
        <tbody className="max-md:block max-md:space-y-3">
          {rounds.map((round) => (
            <tr key={round.round} className={`border-line align-top md:border-b md:last:border-0 ${MOBILE_ROW}`} data-testid="round-row">
              <th scope="row" className="py-3 pr-3 text-left font-semibold whitespace-nowrap max-md:col-start-1 max-md:row-start-1 max-md:mb-1.5 max-md:p-0 max-md:text-base">
                {roundNameOf(round.round)}
              </th>
              {columns.map((column) => (
                <td key={column.key} data-label={column.label} className={`num px-3 py-3.5 md:whitespace-nowrap ${MOBILE_CELL}`}>
                  {/* 모바일 카드에선 셀이 두 칸 격자라, 내용(날짜·물결·추가 접수)이 한 칸에 모이게 감싼다 */}
                  <span>{column.render(round)}</span>
                </td>
              ))}
              {/* 모바일 카드에선 맨 위 오른쪽(회차 이름 옆) */}
              <td className="py-3 pl-3 max-md:col-start-2 max-md:row-start-1 max-md:mb-1.5 max-md:justify-self-end max-md:p-0">
                <StatusBadge timeline={compactTimeline(roundStatusTimeline(round))} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
