import type { IsoDate } from "@/lib/data/types";
import type { YearSchedule } from "@/lib/data/repository";
import type { EstimatedRound } from "@/lib/schedule/estimate";
import { SectionHeader } from "@/components/ui/headers";
import { RoundSchedule } from "./RoundSchedule";
import { roundNameOf } from "@/lib/schedule/roundName";

interface YearSectionProps {
  schedule: YearSchedule;
  qualificationName: string;
  renderedOn: IsoDate;
  /** 공고 전이면 직전 해 일정으로 만든 예상 시기 (없으면 빈 배열) */
  estimate: EstimatedRound[];
}

const NOTICE = "rounded-card bg-white p-5 text-sm text-sub";

export function YearSection({ schedule, qualificationName, renderedOn, estimate }: YearSectionProps) {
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
      {rounds.length === 0 && !isUnavailable && estimate.length === 0 && (
        <p className={NOTICE} data-testid="not-announced">
          {year}년 {qualificationName} 일정이 아직 공고되지 않았습니다. 공고되면 자동으로 반영됩니다.
        </p>
      )}
      {rounds.length === 0 && !isUnavailable && estimate.length > 0 && (
        <EstimatedSchedule year={year} qualificationName={qualificationName} estimate={estimate} />
      )}
    </section>
  );
}

/** 공고 전: 직전 해 일정으로 만든 예상 시기. 확정 일정으로 오해하지 않게 "참고·예상"을 분명히 붙인다 */
function EstimatedSchedule({ year, qualificationName, estimate }: { year: number; qualificationName: string; estimate: EstimatedRound[] }) {
  return (
    <div className="space-y-4 rounded-card bg-white p-5" data-testid="estimated-schedule">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-semibold">{year}년 예상 시기</p>
        <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-semibold text-warn">참고·예상</span>
      </div>
      <p className="text-sm text-sub">
        {year}년 {qualificationName} 일정은 아직 공고 전입니다. 아래는 {year - 1}년 일정을 바탕으로 한 <strong className="text-ink">예상</strong>이며
        실제 일정과 다를 수 있어요. 큐넷이 공고하면 이 페이지에 확정 일정이 자동으로 반영됩니다.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {estimate.map(({ round, lines }) => (
          <li key={round} className="rounded-xl bg-canvas p-4">
            <p className="text-sm font-bold">{roundNameOf(round)} (예상)</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {lines.map(({ label, when }) => (
                <div key={label} className="contents">
                  <dt className="text-sub">{label}</dt>
                  <dd className="num">{when}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <a href="#calendar-actions" className="inline-block text-sm font-semibold text-brand-strong hover:underline">
        공고되면 캘린더로 받기 →
      </a>
    </div>
  );
}
