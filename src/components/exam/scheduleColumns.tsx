import type { ReactNode } from "react";
import type { ExamRound } from "@/lib/data/types";
import { DateText, PeriodText } from "@/components/common/DateText";
import { examLabelOf, stagesOf } from "@/lib/schedule/stages";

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
        <span className="block text-xs text-sub">
          추가 <PeriodText period={round.writtenRegExtra} />
        </span>
      )}
    </>
  );
}

/** 표와 모바일 카드가 함께 쓰는 일정 항목 */
export const SCHEDULE_COLUMNS: ScheduleColumn[] = [
  {
    key: "writtenReg",
    label: "필기 원서접수",
    render: (r) => <WrittenRegistration round={r} />,
  },
  {
    key: "writtenExam",
    label: "필기시험",
    render: (r) => <PeriodText period={r.writtenExam} />,
  },
  {
    key: "writtenPass",
    label: "필기 합격발표",
    render: (r) => <DateText date={r.writtenPass} />,
  },
  {
    key: "practicalReg",
    label: "실기 원서접수",
    render: (r) => <PeriodText period={r.practicalReg} />,
  },
  {
    key: "practicalExam",
    label: "실기시험",
    render: (r) => <PeriodText period={r.practicalExam} />,
  },
  {
    key: "finalPass",
    label: "최종 합격발표",
    render: (r) => <DateText date={r.finalPass} />,
  },
];

/**
 * 회차들에 맞는 일정 항목. 국가전문자격은 단계(1차·2차·면접…)마다 접수·시험·발표 3칸.
 * 단계 이름은 그 단계가 있는 첫 회차를 따른다.
 */
export function scheduleColumnsFor(rounds: ExamRound[]): ScheduleColumn[] {
  if (!rounds.some((round) => round.stages)) return SCHEDULE_COLUMNS;

  const stageCount = Math.max(...rounds.map((round) => stagesOf(round).length));
  return Array.from({ length: stageCount }, (_, index) => {
    const label = rounds.map((round) => stagesOf(round)[index]?.label).find(Boolean) ?? `${index + 1}단계`;
    const isFinal = stageCount > 1 && index === stageCount - 1;
    const stage = (round: ExamRound) => stagesOf(round)[index];
    return [
      {
        key: `stage${index}-reg`,
        label: `${label} 원서접수`,
        render: (r: ExamRound) => <PeriodText period={stage(r)?.registrations[0]?.period ?? null} />,
      },
      {
        key: `stage${index}-exam`,
        label: examLabelOf(label),
        render: (r: ExamRound) => <PeriodText period={stage(r)?.exam ?? null} />,
      },
      {
        key: `stage${index}-pass`,
        label: isFinal ? "최종 합격발표" : `${label} 합격발표`,
        render: (r: ExamRound) => <DateText date={stage(r)?.pass ?? null} />,
      },
    ];
  }).flat();
}
