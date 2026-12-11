"use client";

import { SectionHeader } from "@/components/ui/headers";
import type { ExamRound, IsoDate } from "@/lib/data/types";
import { CHECKLIST, roundKeyOf, selectableRounds, upcomingMilestones, weeksLeftText, type Plan } from "@/lib/planner/plan";
import { usePlans } from "@/lib/planner/usePlans";
import { formatDday, formatShortDate } from "@/lib/schedule/date";
import { roundTitleOf } from "@/lib/schedule/roundName";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { StudyCalculator } from "./StudyCalculator";

interface ExamPlannerProps {
  slug: string;
  qualificationName: string;
  rounds: ExamRound[];
}

const CARD = "rounded-card bg-white p-5";

/** 나의 시험 플래너: 목표 회차를 정하면 가까운 할 일의 D-day와 체크리스트. 브라우저에만 저장 */
export function ExamPlanner({ slug, qualificationName, rounds }: ExamPlannerProps) {
  const today = useSeoulToday();
  const { plans, choose, check, remove } = usePlans();

  return (
    <section className="space-y-4" aria-labelledby="planner-heading">
      <SectionHeader id="planner-heading" title="나의 시험 플래너" description="목표 회차를 정하면 남은 날과 할 일을 챙겨 드려요. 이 브라우저에만 저장돼요." />
      {!today || !plans ? (
        <div className="skeleton h-[120px] rounded-card" aria-hidden />
      ) : (
        <PlannerBody
          plan={plans[slug] ?? null}
          rounds={rounds}
          today={today}
          qualificationName={qualificationName}
          onChoose={(roundKey) => choose(slug, roundKey)}
          onCheck={(id) => check(slug, id)}
          onRemove={() => remove(slug)}
        />
      )}
    </section>
  );
}

interface PlannerBodyProps {
  plan: Plan | null;
  rounds: ExamRound[];
  today: IsoDate;
  qualificationName: string;
  onChoose(roundKey: string): void;
  onCheck(id: Plan["checks"][number]): void;
  onRemove(): void;
}

function PlannerBody({ plan, rounds, today, qualificationName, onChoose, onCheck, onRemove }: PlannerBodyProps) {
  const choices = selectableRounds(rounds, today);
  const target = plan ? rounds.find((round) => roundKeyOf(round) === plan.roundKey) : undefined;

  if (!plan || !target) {
    if (choices.length === 0) return <p className={`${CARD} text-sm text-sub`}>고를 수 있는 회차가 없어요. 다음 일정이 공고되면 정할 수 있어요.</p>;
    return (
      <div className={CARD}>
        <p className="text-sm font-semibold">어느 회차에 {qualificationName} 시험을 볼까요?</p>
        <RoundChoices rounds={choices} selectedKey={null} onChoose={onChoose} />
      </div>
    );
  }

  const upcoming = upcomingMilestones(target, today);
  return (
    <div className={`${CARD} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-bold">목표: {roundTitleOf(target.year, target.round)}</p>
        <button type="button" onClick={onRemove} className="text-xs font-semibold text-sub hover:text-ink hover:underline">
          목표 지우기
        </button>
      </div>

      {upcoming.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-3">
          {upcoming.map((milestone) => (
            <li key={milestone.label} className="rounded-2xl bg-canvas px-4 py-3">
              <p className="text-xs font-semibold text-sub">{milestone.label}</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="num text-xl font-bold text-brand-strong">{formatDday(milestone.days)}</span>
                {weeksLeftText(milestone.days) && <span className="text-xs text-sub">{weeksLeftText(milestone.days)}</span>}
              </p>
              <p className="num text-xs text-sub">{formatShortDate(milestone.date)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-sub">이 회차 일정이 모두 끝났어요.</p>
      )}

      <StudyCalculator round={target} today={today} />

      <fieldset>
        <legend className="text-sm font-semibold text-sub">체크리스트</legend>
        <ul className="mt-2 flex flex-wrap gap-2">
          {CHECKLIST.map((item) => {
            const isDone = plan.checks.includes(item.id);
            return (
              <li key={item.id}>
                <label
                  className={`press inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ${
                    isDone ? "bg-brand-soft text-brand-strong" : "bg-canvas text-ink hover:bg-line"
                  }`}
                >
                  <input type="checkbox" checked={isDone} onChange={() => onCheck(item.id)} className="h-4 w-4 accent-[var(--color-brand)]" />
                  {item.label}
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {choices.length > 1 && (
        <details className="text-sm">
          <summary className="font-semibold text-sub">목표 회차 바꾸기</summary>
          <RoundChoices rounds={choices} selectedKey={plan.roundKey} onChoose={onChoose} />
        </details>
      )}
    </div>
  );
}

function RoundChoices({ rounds, selectedKey, onChoose }: { rounds: ExamRound[]; selectedKey: string | null; onChoose(roundKey: string): void }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {rounds.map((round) => {
        const key = roundKeyOf(round);
        const isSelected = key === selectedKey;
        return (
          <li key={key}>
            <button
              type="button"
              onClick={() => onChoose(key)}
              aria-pressed={isSelected}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ${isSelected ? "bg-brand text-white" : "bg-canvas text-ink hover:bg-line"}`}
            >
              {roundTitleOf(round.year, round.round)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
