import type { ReactNode } from "react";
import type { ExamRound } from "@/lib/data/types";
import { DateText, PeriodText } from "@/components/common/DateText";

export interface ScheduleColumn {
  key: string;
  label: string;
  render: (round: ExamRound) => ReactNode;
}

function WrittenRegistration({ round }: { round: ExamRound }) {
  return (
    <>
      <PeriodText period={round.writtenReg} />
      {round.writtenRegExtra && (
        <span className="block text-xs text-zinc-500 dark:text-zinc-400">
          추가 <PeriodText period={round.writtenRegExtra} />
        </span>
      )}
    </>
  );
}

/** 표와 모바일 카드가 함께 쓰는 일정 항목 */
export const SCHEDULE_COLUMNS: ScheduleColumn[] = [
  { key: "writtenReg", label: "필기 원서접수", render: (r) => <WrittenRegistration round={r} /> },
  { key: "writtenExam", label: "필기시험", render: (r) => <PeriodText period={r.writtenExam} /> },
  { key: "writtenPass", label: "필기 합격발표", render: (r) => <DateText date={r.writtenPass} /> },
  { key: "practicalReg", label: "실기 원서접수", render: (r) => <PeriodText period={r.practicalReg} /> },
  { key: "practicalExam", label: "실기시험", render: (r) => <PeriodText period={r.practicalExam} /> },
  { key: "finalPass", label: "최종 합격발표", render: (r) => <DateText date={r.finalPass} /> },
];
