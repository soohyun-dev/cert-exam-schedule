"use client";

import { SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import { useState, type CSSProperties } from "react";
import { SectionHeader } from "@/components/ui/headers";
import type { ExamRound, IsoDate } from "@/lib/data/types";
import { exemptionOf, passedWrittenRounds, type ExemptionResult } from "@/lib/exemption/exemption";
import { formatDday, formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import { roundTitleOf } from "@/lib/schedule/roundName";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { useCountUp } from "@/lib/ui/useCountUp";

export const EXEMPTION_SECTION_ID = "written-exemption";

const CHIP = "press rounded-full px-3.5 py-2 text-sm font-semibold transition-colors";
const staggerStyle = (index: number) => ({ "--i": index }) as CSSProperties;

type Pick = { kind: "round"; key: string; passDate: IsoDate } | { kind: "date"; passDate: IsoDate };

/**
 * 필기 면제 기간 계산: 필기 합격 회차(또는 발표일)를 고르면 면제가 끝나는 날과 그 안에 볼 수 있는 실기 회차.
 * 국가기술자격만 (국가전문자격은 면제 규칙이 종목마다 다름).
 */
export function ExemptionCalculator({ qualificationName, rounds }: { qualificationName: string; rounds: ExamRound[] }) {
  const today = useSeoulToday();
  return (
    <section id={EXEMPTION_SECTION_ID} className={`space-y-4 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="exemption-heading">
      <SectionHeader id="exemption-heading" title="필기 면제 기간 계산" description="필기에 붙었다면, 면제가 끝나기 전에 볼 수 있는 실기 회차를 알려 드려요." />
      {!today ? (
        <div className="skeleton h-[132px] rounded-card" aria-hidden />
      ) : (
        <div className="rounded-card bg-white p-5">
          <ExemptionPicker qualificationName={qualificationName} rounds={rounds} today={today} />
        </div>
      )}
    </section>
  );
}

/** 합격 회차(또는 발표일) 고르기 + 결과. 종목 페이지와 필기 면제 계산 페이지가 같이 씀 */
export function ExemptionPicker({ qualificationName, rounds, today }: { qualificationName: string; rounds: ExamRound[]; today: IsoDate }) {
  const [pick, setPick] = useState<Pick | null>(null);
  const passed = passedWrittenRounds(rounds, today);

  return (
    <div className="space-y-5">
    <div>
      <p className="text-sm font-semibold">언제 {qualificationName} 필기에 합격했나요?</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {passed.map(({ round, passDate }) => {
          const key = `${round.year}-${round.round}`;
          const isSelected = pick?.kind === "round" && pick.key === key;
          return (
            <li key={key}>
              <button type="button" aria-pressed={isSelected} onClick={() => setPick({ kind: "round", key, passDate })} className={`${CHIP} ${isSelected ? "bg-brand text-white" : "bg-canvas hover:bg-line"}`}>
                {roundTitleOf(round.year, round.round)} <span className="num font-normal opacity-80">· {formatShortDate(passDate)} 발표</span>
              </button>
            </li>
          );
        })}
        <li>
          <label className={`${CHIP} inline-flex items-center gap-2 ${pick?.kind === "date" ? "bg-brand text-white" : "bg-canvas hover:bg-line"}`}>
            {passed.length > 0 ? "다른 날짜" : "합격 발표일"}
            <input
              type="date"
              max={today}
              value={pick?.kind === "date" ? pick.passDate : ""}
              onChange={(event) => event.target.value && setPick({ kind: "date", passDate: event.target.value })}
              className="num rounded-lg bg-white px-2 py-0.5 text-ink"
              aria-label="필기 합격 발표일"
            />
          </label>
        </li>
      </ul>
    </div>
    {pick && <ExemptionView key={pick.passDate} result={exemptionOf(rounds, pick.passDate, today)} />}
    </div>
  );
}

function ExemptionView({ result }: { result: ExemptionResult }) {
  const isExpired = result.daysLeft < 0;
  const daysLeft = useCountUp(Math.max(0, result.daysLeft));
  const hasNothing = result.chances.length === 0 && result.estimated.length === 0;

  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div className="stagger rounded-2xl bg-canvas p-4" style={staggerStyle(0)}>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sub">면제가 끝나는 날</p>
            <p className="num mt-0.5 text-lg font-bold">{isExpired ? "이미 끝났어요" : `${result.end.slice(0, 4)}년 ${formatShortDate(result.end)} 무렵`}</p>
          </div>
          {!isExpired && <p className="num text-3xl font-bold text-brand-strong">{formatDday(daysLeft)}</p>}
        </div>
        {/* 2년 중 지난 만큼 차오르는 막대 */}
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
          <span className="block h-full origin-left animate-[grow-x_0.9s_cubic-bezier(0.16,1,0.3,1)_both] rounded-full bg-gradient-to-r from-brand to-brand-bright" style={{ width: `${Math.round(result.elapsed * 100)}%` }} />
        </div>
      </div>

      {hasNothing ? (
        <p className="text-sm text-sub">{isExpired ? "면제 기간이 지나 필기부터 다시 봐야 해요." : "면제 기간 안에 남은 실기 접수가 없어요."}</p>
      ) : (
        <ul className="space-y-2">
          {result.chances.map((chance, index) => (
            <li key={chance.key} className={`stagger rounded-2xl px-4 py-3 ${chance.fit === "edge" ? "bg-warn-soft" : "bg-canvas"}`} style={staggerStyle(index + 1)}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold">{roundTitleOf(chance.year, chance.round)}</p>
                <p className="num text-sm text-sub">{chance.stageLabel} 접수 {formatShortPeriod(chance.registration)}</p>
              </div>
              {chance.exam && <p className="num mt-0.5 text-right text-xs text-sub">{chance.stageLabel} 시험 {formatShortPeriod(chance.exam)}</p>}
              {chance.fit === "edge" && <p className="mt-1 text-xs font-semibold text-warn">접수 기간 중에 면제가 끝나요. 일찍 접수하고 큐넷에서 꼭 확인하세요.</p>}
            </li>
          ))}
          {result.estimated.map((chance, index) => (
            <li key={chance.key} className="stagger rounded-2xl border border-dashed border-line px-4 py-3" style={staggerStyle(result.chances.length + index + 1)}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold text-sub">
                  {roundTitleOf(chance.year, chance.round)} <span className="ml-1 rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn">예상</span>
                </p>
                <p className="text-sm text-sub">
                  {chance.stageLabel} 접수 {chance.registrationWhen}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs leading-relaxed text-sub">
        큐넷 공고 기준: 필기 합격자 발표일로부터 2년간 면제, 실기 원서접수 시점에 면제가 끝났으면 접수할 수 없어요. 정확한 마지막 날은 큐넷 마이페이지에서 확인하세요.
      </p>
    </div>
  );
}
