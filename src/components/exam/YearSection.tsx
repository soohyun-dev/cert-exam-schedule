import type { IsoDate } from "@/lib/data/types";
import type { YearSchedule } from "@/lib/data/repository";
import { SectionHeader } from "@/components/ui/headers";
import { RoundSchedule } from "./RoundSchedule";

interface YearSectionProps {
  schedule: YearSchedule;
  qualificationName: string;
  renderedOn: IsoDate;
}

const NOTICE = "rounded-card bg-white p-5 text-sm text-sub";

export function YearSection({ schedule, qualificationName, renderedOn }: YearSectionProps) {
  const { year, rounds, isUnavailable } = schedule;
  const headingId = `year-${year}`;
  return (
    <section className="space-y-4" aria-labelledby={headingId}>
      <SectionHeader id={headingId} title={`${year}년 회차별 일정`} />
      {rounds.length > 0 && <RoundSchedule rounds={rounds} renderedOn={renderedOn} />}
      {rounds.length === 0 && isUnavailable && (
        <p className={NOTICE} data-testid="unavailable">
          {year}년 일정을 잠시 불러오지 못했습니다. 다음 갱신 때 다시 시도합니다.
        </p>
      )}
      {rounds.length === 0 && !isUnavailable && (
        <p className={NOTICE} data-testid="not-announced">
          {year}년 {qualificationName} 일정이 아직 공고되지 않았습니다. 공고되면 자동으로 반영됩니다.
        </p>
      )}
    </section>
  );
}
