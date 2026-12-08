import type { IsoDate } from "@/lib/data/types";
import type { YearSchedule } from "@/lib/data/repository";
import { RoundSchedule } from "./RoundSchedule";

interface YearSectionProps {
  schedule: YearSchedule;
  qualificationName: string;
  renderedOn: IsoDate;
}

export function YearSection({ schedule: { year, rounds }, qualificationName, renderedOn }: YearSectionProps) {
  const headingId = `year-${year}`;
  return (
    <section className="space-y-3" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-lg font-bold">
        {year}년 회차별 일정
      </h2>
      {rounds.length > 0 ? (
        <RoundSchedule rounds={rounds} renderedOn={renderedOn} />
      ) : (
        <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400" data-testid="not-announced">
          {year}년 {qualificationName} 일정이 아직 공고되지 않았습니다. 공고되면 자동으로 반영됩니다.
        </p>
      )}
    </section>
  );
}
