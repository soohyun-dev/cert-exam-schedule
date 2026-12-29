import type { IsoDate } from "@/lib/data/types";
import type { YearSchedule } from "@/lib/data/repository";
import type { EstimatedRound } from "@/lib/schedule/estimate";
import { SectionHeader } from "@/components/ui/headers";
import { RoundSchedule } from "./RoundSchedule";
import { roundNameOf } from "@/lib/schedule/roundName";
import { formatShortDate } from "@/lib/schedule/date";
import type { PlanAnnouncement } from "@/lib/data/announcedPlan";

interface YearSectionProps {
  schedule: YearSchedule;
  qualificationName: string;
  renderedOn: IsoDate;
  /** 공고 전이면 직전 해 일정으로 만든 예상 시기 (없으면 빈 배열) */
  estimate: EstimatedRound[];
}

const NOTICE = "rounded-card bg-white p-5 text-sm text-sub";

export function YearSection({ schedule, qualificationName, renderedOn, estimate }: YearSectionProps) {
  const { year, rounds, isUnavailable, announcement } = schedule;
  const headingId = `year-${year}`;
  return (
    <section className="space-y-4" aria-labelledby={headingId}>
      <SectionHeader id={headingId} title={`${year}년 회차별 일정`} />
      {/* 공고 기준 안내는 표보다 먼저 읽히게 제목 바로 밑에 */}
      {announcement && rounds.length > 0 && <PlanNote announcement={announcement} />}
      {rounds.length > 0 && <RoundSchedule rounds={rounds} renderedOn={renderedOn} />}
      {announcement?.notHeld && rounds.length === 0 && (
        <p className={NOTICE} data-testid="not-held">
          {year}년에는 {qualificationName} 정기시험이 없습니다({announcementSourceOf(announcement)}).
        </p>
      )}
      {rounds.length === 0 && isUnavailable && (
        <p className={NOTICE} data-testid="unavailable">
          {year}년 일정을 잠시 불러오지 못했습니다. 다음 갱신 때 다시 시도합니다.
        </p>
      )}
      {rounds.length === 0 && !isUnavailable && !announcement && estimate.length === 0 && (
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

function announcementSourceOf({ source }: PlanAnnouncement): string {
  const [year, month, day] = source.announcedOn.split("-").map(Number);
  const title = source.title.endsWith("공고") ? source.title : `${source.title} 공고`;
  return `큐넷 ${title}(${year}.${month}.${day}.) 기준`;
}

/** 시험일정 API에 들어오기 전, 시행계획 공고로 채운 해: 출처와 공고에만 있는 실기 2차 발표일 */
function PlanNote({ announcement }: { announcement: PlanAnnouncement }) {
  const { secondPasses } = announcement;
  return (
    <p className={NOTICE} data-testid="plan-note">
      {announcementSourceOf(announcement)}이며, {announcement.source.caveat ?? "종목별 시험일은 원서접수 때 확인할 수 있어요"}.
      {secondPasses.length > 0 && (
        <>
          {" "}
          실기 합격발표는 1차(현지채점) 날짜이고, 중앙채점 종목은 2차{" "}
          <span className="num">{secondPasses.map(({ round, date }) => `${roundNameOf(round)} ${formatShortDate(date)}`).join(" · ")}</span>에 발표해요.
        </>
      )}
    </p>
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
