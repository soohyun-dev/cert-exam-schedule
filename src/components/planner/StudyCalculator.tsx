"use client";

import type { ExamRound, IsoDate } from "@/lib/data/types";
import { DAYS_PER_WEEK_OPTIONS, HOURS_PER_DAY_OPTIONS, studyEstimates } from "@/lib/planner/study";
import { useStudyPace } from "@/lib/planner/useStudyPace";
import { formatShortDate } from "@/lib/schedule/date";

const SELECT = "rounded-lg bg-canvas px-2 py-1 text-sm font-semibold text-ink";

/** 플래너 안: 내 공부 속도로 시험까지 공부할 수 있는 날과 총 시간 */
export function StudyCalculator({ round, today }: { round: ExamRound; today: IsoDate }) {
  const { pace, update } = useStudyPace();
  const estimates = studyEstimates(round, today, pace);
  if (estimates.length === 0) return null;

  return (
    <div className="space-y-3 rounded-2xl bg-canvas/60 p-4">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-semibold">준비 기간 계산</span>
        <label className="flex items-center gap-1 text-sub">
          하루
          <select aria-label="하루 공부 시간" value={pace.hoursPerDay} onChange={(event) => update({ hoursPerDay: Number(event.target.value) })} className={SELECT}>
            {HOURS_PER_DAY_OPTIONS.map((hours) => (
              <option key={hours} value={hours}>
                {hours}시간
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1 text-sub">
          일주일
          <select aria-label="일주일 공부 일수" value={pace.daysPerWeek} onChange={(event) => update({ daysPerWeek: Number(event.target.value) })} className={SELECT}>
            {DAYS_PER_WEEK_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {days}일
              </option>
            ))}
          </select>
        </label>
      </p>
      <ul className="space-y-1.5 text-sm">
        {estimates.map((estimate) => (
          <li key={estimate.label} className="num flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-sub">
              {estimate.label}({formatShortDate(estimate.examDate)})까지
            </span>
            <span>
              공부할 수 있는 날 <strong>{estimate.studyDays}일</strong> · 총 <strong className="text-brand-strong">{estimate.totalHours}시간</strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
