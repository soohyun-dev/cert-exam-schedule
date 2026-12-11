"use client";

import { useSearchParams } from "next/navigation";
import { useState, type CSSProperties, type ReactNode } from "react";
import { judgeEligibility, type EligibilityResult, type Gap } from "@/lib/eligibility/eligibility";
import { CHECK_LABEL, ELIGIBILITY_BASIS, type Check, type Clause, type Education, type Extra, type HeldGrade, type TargetGrade } from "@/lib/eligibility/rules";
import { SITE } from "@/lib/site";

type Target = TargetGrade | "기능사";

const TARGETS: Target[] = ["기능사", "산업기사", "기사", "기능장", "기술사"];
const HELD_OPTIONS: { value: HeldGrade | null; label: string }[] = [
  { value: null, label: "없음" },
  { value: "기능사", label: "기능사" },
  { value: "산업기사", label: "산업기사" },
  { value: "기사", label: "기사" },
  { value: "기능장", label: "기능장" },
  { value: "기술사", label: "기술사" },
];
const EDUCATION_OPTIONS: { value: Education; label: string }[] = [
  { value: "highSchool", label: "고졸 이하" },
  { value: "college2Expected", label: "2년제 최종학년" },
  { value: "college2", label: "2년제 졸업" },
  { value: "college3Expected", label: "3년제 최종학년" },
  { value: "college3", label: "3년제 졸업" },
  { value: "universityExpected", label: "4년제 최종학년" },
  { value: "university", label: "4년제 졸업" },
];
const EXTRA_OPTIONS: { value: Extra; label: string }[] = [
  { value: "foreign", label: "외국에서 같은 종목 자격을 땄어요" },
  { value: "contest", label: "기능경기대회에 입상했어요" },
  { value: "masterCourse", label: "기능대학 기능장과정을 마쳤거나 다니는 중이에요" },
  { value: "engineerTraining", label: "기사 수준 기술훈련과정을 마쳤어요" },
  { value: "engineerTrainingExpected", label: "기사 수준 기술훈련과정을 절반 넘게 받는 중이에요" },
  { value: "industrialTraining", label: "산업기사 수준 기술훈련과정을 마쳤어요" },
  { value: "industrialTrainingExpected", label: "산업기사 수준 기술훈련과정을 절반 넘게 받는 중이에요" },
];
const MAX_YEARS = 10;

const CHIP = "press rounded-full px-3.5 py-2 text-sm font-semibold transition-colors";
const chipClass = (isOn: boolean) => `${CHIP} ${isOn ? "bg-brand text-white" : "bg-canvas hover:bg-line"}`;
const staggerStyle = (index: number) => ({ "--i": index }) as CSSProperties;

const isTarget = (value: string | null): value is Target => TARGETS.includes(value as Target);

/** 응시자격 자가진단: 등급 → 보유 자격 → 학력 → 경력(→ 그 밖에)을 고르면 바로 아래에 결과 */
export function EligibilityCheck() {
  const preset = useSearchParams().get("grade");
  const [target, setTarget] = useState<Target | null>(isTarget(preset) ? preset : null);
  const [held, setHeld] = useState<HeldGrade | null | undefined>(undefined);
  const [education, setEducation] = useState<Education | null>(null);
  const [years, setYears] = useState(0);
  const [extras, setExtras] = useState<Extra[]>([]);

  const isNoRestriction = target === "기능사";
  const isAnswered = target !== null && (isNoRestriction || (held !== undefined && education !== null));
  const toggleExtra = (extra: Extra) => setExtras((current) => (current.includes(extra) ? current.filter((item) => item !== extra) : [...current, extra]));

  return (
    <div className="space-y-4">
      <Question index={0} title="어떤 등급에 응시하려고 하나요?">
        {TARGETS.map((grade) => (
          <button key={grade} type="button" aria-pressed={target === grade} onClick={() => setTarget(grade)} className={chipClass(target === grade)}>
            {grade}
          </button>
        ))}
      </Question>
      {target && !isNoRestriction && (
        <>
          <Question index={1} title="가진 국가기술자격 중 가장 높은 등급은요?">
            {HELD_OPTIONS.map((option) => (
              <button key={option.label} type="button" aria-pressed={held === option.value} onClick={() => setHeld(option.value)} className={chipClass(held === option.value)}>
                {option.label}
              </button>
            ))}
          </Question>
          {held !== undefined && (
            <Question index={2} title="최종 학력은요?" hint="최종학년 = 필기시험일에 마지막 학년 재학 중(졸업예정자)">
              {EDUCATION_OPTIONS.map((option) => (
                <button key={option.value} type="button" aria-pressed={education === option.value} onClick={() => setEducation(option.value)} className={chipClass(education === option.value)}>
                  {option.label}
                </button>
              ))}
            </Question>
          )}
          {education !== null && (
            <Question index={3} title="응시하려는 분야와 관련된 실무 경력은요?">
              <YearsStepper years={years} onChange={setYears} />
            </Question>
          )}
          {education !== null && (
            <details className="stagger rounded-card bg-white p-5" style={staggerStyle(4)}>
              <summary className="text-sm font-semibold">그 밖에 해당하는 것 (선택)</summary>
              <ul className="mt-3 space-y-2">
                {EXTRA_OPTIONS.map((option) => (
                  <li key={option.value}>
                    <label className="flex items-center gap-2.5 text-sm">
                      <input type="checkbox" checked={extras.includes(option.value)} onChange={() => toggleExtra(option.value)} className="size-4 accent-[var(--color-brand)]" />
                      {option.label}
                    </label>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
      {isAnswered && target && <ResultCard target={target} result={judgeEligibility(target, { held: held ?? null, education: education ?? "highSchool", years, extras })} />}
    </div>
  );
}

function Question({ index, title, hint, children }: { index: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="stagger rounded-card bg-white p-5" style={staggerStyle(index)}>
      <legend className="float-left w-full text-sm font-semibold">{title}</legend>
      {hint && <p className="clear-both pt-1 text-xs text-sub">{hint}</p>}
      <div className="clear-both flex flex-wrap gap-2 pt-3">{children}</div>
    </fieldset>
  );
}

function YearsStepper({ years, onChange }: { years: number; onChange(years: number): void }) {
  const STEP = "press flex size-10 items-center justify-center rounded-full bg-canvas text-lg font-bold hover:bg-line disabled:opacity-40";
  return (
    <div className="flex items-center gap-4">
      <button type="button" aria-label="경력 1년 줄이기" disabled={years === 0} onClick={() => onChange(years - 1)} className={STEP}>
        −
      </button>
      <output aria-live="polite" className="num min-w-20 text-center text-2xl font-bold">
        {years === MAX_YEARS ? `${MAX_YEARS}년 이상` : `${years}년`}
      </output>
      <button type="button" aria-label="경력 1년 늘리기" disabled={years === MAX_YEARS} onClick={() => onChange(years + 1)} className={STEP}>
        +
      </button>
    </div>
  );
}

const RESULT_STYLE = {
  eligible: { box: "bg-brand-soft", title: "text-brand-strong", label: "응시할 수 있어요" },
  conditional: { box: "bg-info-soft", title: "text-info", label: "이 조건에 해당하면 응시할 수 있어요" },
  notYet: { box: "bg-white", title: "text-ink", label: "고른 조건으로는 해당하는 조항이 없어요" },
} as const;

function ResultCard({ target, result }: { target: Target; result: EligibilityResult }) {
  const style = RESULT_STYLE[result.kind];
  const checks = result.kind === "conditional" ? uniqueChecks(result.clauses) : [];
  // 답을 바꿀 때마다 결과가 다시 떠오르게
  const resultKey = result.kind === "notYet" ? `n-${result.nearest.map(({ clause }) => clause.no).join()}` : `${result.kind}-${result.clauses.map((clause) => clause.no).join()}`;

  return (
    <section key={resultKey} aria-live="polite" aria-label="자가진단 결과" className={`animate-step-in space-y-4 rounded-card p-5 ${style.box}`}>
      <p className={`text-lg font-bold ${style.title}`}>
        {target} · {style.label}
      </p>
      {target === "기능사" && <p className="text-sm">기능사는 응시자격 제한이 없어요.</p>}
      {result.kind !== "notYet" && result.clauses.length > 0 && <ClauseList target={target} clauses={result.clauses} />}
      {checks.length > 0 && (
        <div className="rounded-2xl bg-white p-4 text-sm">
          <p className="font-semibold">큐넷에서 확인할 것</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sub">
            {checks.map((check) => (
              <li key={check}>{CHECK_LABEL[check]}</li>
            ))}
          </ul>
        </div>
      )}
      {result.kind === "notYet" && (
        <div className="space-y-2 text-sm">
          {result.nearest.length > 0 && <p className="font-semibold">가장 가까운 길</p>}
          <ul className="space-y-2">
            {result.nearest.map(({ clause, gaps }, index) => (
              <li key={clause.no} className="stagger rounded-2xl bg-canvas px-4 py-3" style={staggerStyle(index)}>
                <p className="font-semibold">{gaps.map(gapText).join(" · ")}</p>
                <p className="mt-0.5 text-xs text-sub">
                  {target} {clause.no}호: {clause.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs leading-relaxed text-sub">
        {ELIGIBILITY_BASIS} 기준 참고용이에요. 최종 판단은 큐넷 응시자격 서류 심사로 정해져요.{" "}
        <a href={SITE.qnetUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-strong hover:underline">
          큐넷 ↗
        </a>
      </p>
    </section>
  );
}

function ClauseList({ target, clauses }: { target: Target; clauses: Clause[] }) {
  return (
    <ul className="space-y-2 text-sm">
      {clauses.map((clause, index) => (
        <li key={clause.no} className="stagger rounded-2xl bg-white px-4 py-3" style={staggerStyle(index)}>
          <span className="font-semibold">
            {target} {clause.no}호
          </span>{" "}
          <span className="text-sub">{clause.text}</span>
        </li>
      ))}
    </ul>
  );
}

const uniqueChecks = (clauses: Clause[]): Check[] => [...new Set(clauses.flatMap((clause) => clause.checks))];

function gapText(gap: Gap): string {
  if (gap.kind === "years") return `관련 경력 ${gap.short}년 더`;
  if (gap.kind === "cert") return `${gap.grade} 이상 자격 취득`;
  return "";
}
