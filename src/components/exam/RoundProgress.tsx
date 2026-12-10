import type { IsoDate } from "@/lib/data/types";
import { formatShortDate } from "@/lib/schedule/date";
import { roundSteps, type StepState } from "@/lib/schedule/progress";
import type { ExamRound } from "@/lib/data/types";
import { roundTitleOf } from "@/lib/schedule/roundName";

const DOT: Record<StepState, string> = {
  done: "bg-brand border-brand",
  current: "bg-white border-brand ring-4 ring-brand/20",
  next: "bg-white border-brand",
  upcoming: "bg-white border-line",
};

const LABEL: Record<StepState, string> = {
  done: "text-sub",
  current: "text-brand-strong font-bold",
  next: "text-ink font-semibold",
  upcoming: "text-sub",
};

const STATE_TEXT: Record<StepState, string> = { done: "완료", current: "진행 중", next: "다음", upcoming: "예정" };

/** 회차 진행 단계 (지금 어디쯤인지) */
export function RoundProgress({ round, today }: { round: ExamRound; today: IsoDate }) {
  const steps = roundSteps(round, today);
  return (
    <ol className="flex" aria-label={`${roundTitleOf(round.year, round.round)} 진행 단계`}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isLineFilled = step.state === "done";
        return (
          <li key={step.label} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
            {!isLast && (
              <span aria-hidden className={`absolute top-[7px] left-1/2 h-0.5 w-full ${isLineFilled ? "bg-brand" : "bg-line"}`} />
            )}
            <span aria-hidden className={`relative h-4 w-4 rounded-full border-2 ${DOT[step.state]}`} />
            <span className={`mt-2 text-[11px] leading-tight sm:text-xs ${LABEL[step.state]}`}>
              {step.label}
              <span className="sr-only"> {STATE_TEXT[step.state]}</span>
            </span>
            <span className="num mt-0.5 text-[10px] text-sub sm:text-[11px]">{formatShortDate(step.period.start).replace(/\(.\)/, "")}</span>
          </li>
        );
      })}
    </ol>
  );
}
