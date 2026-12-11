"use client";

import { EXAM_SECTION_IDS, SECTION_SCROLL_MARGIN } from "@/lib/exam/sections";
import { SectionHeader } from "@/components/ui/headers";
import type { ExamRound, IsoDate } from "@/lib/data/types";
import { CHECKLIST, estimatedTargets, roundKeyOf, targetRounds, upcomingMilestones, weeksLeftText, type EstimatedTarget, type Plan } from "@/lib/planner/plan";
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
    <section id={EXAM_SECTION_IDS.planner} className={`space-y-4 ${SECTION_SCROLL_MARGIN}`} aria-labelledby="planner-heading">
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
  const choices: Choice[] = [
    ...targetRounds(rounds, today).map((round) => ({ key: roundKeyOf(round), label: roundTitleOf(round.year, round.round) })),
    ...estimatedTargets(rounds, today).map((estimate) => ({ key: estimate.key, label: `${roundTitleOf(estimate.year, estimate.round)} (예상)` })),
  ];
  const target = plan ? rounds.find((round) => roundKeyOf(round) === plan.roundKey) : undefined;
  const estimatedTarget = plan && !target ? estimatedTargets(rounds, today).find((estimate) => estimate.key === plan.roundKey) : undefined;

  if (plan && estimatedTarget) {
    return <EstimatedPlan plan={plan} target={estimatedTarget} choices={choices} onChoose={onChoose} onCheck={onCheck} onRemove={onRemove} />;
  }

  if (!plan || !target) {
    if (choices.length === 0) return <p className={`${CARD} text-sm text-sub`}>고를 수 있는 회차가 없어요. 다음 일정이 공고되면 정할 수 있어요.</p>;
    return (
      <div className={CARD}>
        <p className="text-sm font-semibold">어느 회차에 {qualificationName} 시험을 볼까요?</p>
        <RoundChoices choices={choices} selectedKey={null} onChoose={onChoose} />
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

      <Checklist plan={plan} onCheck={onCheck} />
      <ChangeTarget choices={choices} selectedKey={plan.roundKey} onChoose={onChoose} />
    </div>
  );
}

interface Choice {
  key: string;
  label: string;
}

interface EstimatedPlanProps {
  plan: Plan;
  target: EstimatedTarget;
  choices: Choice[];
  onChoose(roundKey: string): void;
  onCheck(id: Plan["checks"][number]): void;
  onRemove(): void;
}

/** 공고 전 회차를 목표로 정했을 때: 대략의 시기만 보여 주고, 공고되면 같은 키로 실제 일정·D-day가 이어진다 */
function EstimatedPlan({ plan, target, choices, onChoose, onCheck, onRemove }: EstimatedPlanProps) {
  return (
    <div className={`${CARD} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-bold">
          목표: {roundTitleOf(target.year, target.round)} <span className="ml-1 rounded-full bg-warn-soft px-2 py-0.5 align-middle text-xs font-semibold text-warn">예상</span>
        </p>
        <button type="button" onClick={onRemove} className="text-xs font-semibold text-sub hover:text-ink hover:underline">
          목표 지우기
        </button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {target.lines.slice(0, 3).map((line) => (
          <li key={line.label} className="rounded-2xl bg-canvas px-4 py-3">
            <p className="text-xs font-semibold text-sub">{line.label}</p>
            <p className="mt-1 font-bold">{line.when}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-sub">{target.year - 1}년 같은 회차 기준 참고·예상이에요. 공고되면 날짜와 D-day가 자동으로 나와요.</p>
      <Checklist plan={plan} onCheck={onCheck} />
      <ChangeTarget choices={choices} selectedKey={plan.roundKey} onChoose={onChoose} />
    </div>
  );
}

function Checklist({ plan, onCheck }: { plan: Plan; onCheck(id: Plan["checks"][number]): void }) {
  return (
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
  );
}

/** 지금 목표 말고 고를 회차가 있을 때만 */
function ChangeTarget({ choices, selectedKey, onChoose }: { choices: Choice[]; selectedKey: string; onChoose(roundKey: string): void }) {
  if (!choices.some((choice) => choice.key !== selectedKey)) return null;
  return (
    <details className="text-sm">
      <summary className="font-semibold text-sub">목표 회차 바꾸기</summary>
      <RoundChoices choices={choices} selectedKey={selectedKey} onChoose={onChoose} />
    </details>
  );
}

function RoundChoices({ choices, selectedKey, onChoose }: { choices: Choice[]; selectedKey: string | null; onChoose(roundKey: string): void }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {choices.map(({ key, label }) => {
        const isSelected = key === selectedKey;
        return (
          <li key={key}>
            <button
              type="button"
              onClick={() => onChoose(key)}
              aria-pressed={isSelected}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ${isSelected ? "bg-brand text-white" : "bg-canvas text-ink hover:bg-line"}`}
            >
              {label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
