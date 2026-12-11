"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ExamRound } from "@/lib/data/types";
import { useFavoriteSchedules } from "@/lib/favorites/useFavoriteSchedules";
import type { FinderAnswers, PrepMonths, StartStage, Timing } from "@/lib/finder/recommend";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { useSearchIndex } from "@/lib/search/useSearchIndex";
import { FinderAnalyzing } from "./FinderAnalyzing";
import { FinderResult } from "./FinderResult";
import { FinderSkeleton } from "./FinderSkeleton";
import { StepPrep, StepQualification, StepTiming } from "./FinderSteps";

/*
 * 내 시험 일정 찾기: 한 화면에 질문 하나(종목 → 시기 → 준비 기간 → 추천).
 * 고르면 바로 다음으로 넘어가고, 위의 진행 막대와 "이전"으로 언제든 돌아간다.
 * 데이터는 정적 색인 두 개(종목 목록·전 종목 일정)를 페이지에 들어오자마자 받아 두어 단계 사이에 기다림이 없게 한다.
 */
type Step = "qualification" | "timing" | "prep" | "analyzing" | "result";
type Direction = "forward" | "back";
const QUESTION_STEPS: Step[] = ["qualification", "timing", "prep"];

/*
 * 전환은 한 흐름으로: 고른 선택지에 체크 → 지금 화면이 나가는 방향으로 빠지며 흐려짐 → 다음 화면이 이어서 들어옴.
 * 화면을 갈아 끼우는 건 나가는 애니메이션이 끝난 뒤 한 번뿐이라 중간에 다른 화면이 번쩍이지 않는다.
 */
/** 고른 선택지의 체크를 보여 주는 시간 */
const SELECT_FEEDBACK_MS = 160;
/** 지금 화면이 빠지는 시간 (globals.css --animate-step-leave-*와 같게) */
const LEAVE_MS = 180;
/** 추천을 고르는 짧은 연출. 계산은 즉시 끝나지만 결과가 갑자기 튀어나오지 않게 */
const ANALYZING_MS = 1500;

const ENTER_CLASS: Record<Direction, string> = { forward: "animate-step-forward", back: "animate-step-back" };
const LEAVE_CLASS: Record<Direction, string> = { forward: "animate-step-leave-forward", back: "animate-step-leave-back" };

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function FinderFlow() {
  const today = useSeoulToday();
  const index = useSearchIndex(true);
  const schedules = useFavoriteSchedules(true);
  // 종목 페이지에서 "내 회차 찾기"로 오면 종목을 미리 골라 둔다 (?exam=slug)
  const presetSlug = useSearchParams().get("exam");
  const [slug, setSlug] = useState<string | null>(presetSlug);
  const [step, setStep] = useState<Step>(presetSlug ? "timing" : "qualification");
  const [direction, setDirection] = useState<Direction>("forward");
  /** 지금 화면이 빠지는 중이면 그 방향 */
  const [leaving, setLeaving] = useState<Direction | null>(null);
  const [startStage, setStartStage] = useState<StartStage>(0);
  const [timing, setTiming] = useState<Timing | null>(null);
  const [prepMonths, setPrepMonths] = useState<PrepMonths | null>(null);
  const pendingStep = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(pendingStep.current), []);

  if (!today || index.state === "loading" || schedules.state === "loading") return <FinderSkeleton />;
  if (index.state === "error" || schedules.state === "error") return <LoadError />;

  const item = index.data.find((candidate) => candidate.slug === slug) ?? null;
  const rounds: ExamRound[] = item ? schedules.roundsOf(item.slug) : [];
  const stepNumber = QUESTION_STEPS.indexOf(step);

  const goTo = (next: Step, nextDirection: Direction, feedbackMs = 0) => {
    window.clearTimeout(pendingStep.current);
    const enter = () => {
      setLeaving(null);
      setDirection(nextDirection);
      setStep(next);
    };
    if (prefersReducedMotion()) return enter();
    const leave = () => {
      setLeaving(nextDirection);
      pendingStep.current = window.setTimeout(enter, LEAVE_MS);
    };
    if (feedbackMs === 0) leave();
    else pendingStep.current = window.setTimeout(leave, feedbackMs);
  };
  const advance = (next: Step) => goTo(next, "forward", SELECT_FEEDBACK_MS);
  // 움직임을 줄인 사용자에겐 연출 없이 바로 결과
  const showResult = () => (prefersReducedMotion() ? goTo("result", "forward") : advance("analyzing"));
  const goBack = () => goTo(QUESTION_STEPS[Math.max(0, (stepNumber === -1 ? QUESTION_STEPS.length : stepNumber) - 1)], "back");
  const restart = () => {
    setTiming(null);
    setPrepMonths(null);
    goTo("qualification", "back");
  };
  const isDone = step === "analyzing" || step === "result";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Progress current={isDone ? QUESTION_STEPS.length : stepNumber} onBack={step === "qualification" || step === "analyzing" ? null : goBack} />
      {/* 단계가 바뀔 때만 key로 다시 그린다(종목을 고른 순간엔 다시 그리지 않음). 앞으로는 오른쪽에서·뒤로는 왼쪽에서 */}
      <div key={step} className={leaving ? LEAVE_CLASS[leaving] : ENTER_CLASS[direction]} inert={leaving !== null}>
        {step === "qualification" && (
          <StepQualification
            items={index.data}
            selectedSlug={slug}
            onSelect={(picked: SearchItem) => {
              setSlug(picked.slug);
              setStartStage(0);
              setTiming(null);
              advance("timing");
            }}
          />
        )}
        {step === "timing" && item && (
          <StepTiming
            item={item}
            rounds={rounds}
            today={today}
            startStage={startStage}
            selected={timing}
            onStartStage={setStartStage}
            onSelect={(picked) => {
              setTiming(picked);
              advance("prep");
            }}
          />
        )}
        {step === "prep" && item && (
          <StepPrep
            item={item}
            today={today}
            selected={prepMonths}
            onSelect={(picked) => {
              setPrepMonths(picked);
              showResult();
            }}
          />
        )}
        {step === "analyzing" && item && <FinderAnalyzing name={item.name} durationMs={ANALYZING_MS} onDone={() => goTo("result", "forward")} />}
        {step === "result" && item && timing && prepMonths && (
          <FinderResult item={item} rounds={rounds} today={today} answers={{ startStage, timing, prepMonths } satisfies FinderAnswers} onRestart={restart} />
        )}
      </div>
    </div>
  );
}

/** 위: 이전 버튼 + 세 칸 진행 막대 (결과에선 모두 채움) */
function Progress({ current, onBack }: { current: number; onBack: (() => void) | null }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onBack ?? undefined}
        disabled={!onBack}
        aria-label="이전 단계"
        className="press -ml-2 flex h-9 w-9 items-center justify-center rounded-full text-ink transition-opacity hover:bg-white disabled:opacity-0"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
          <path d="m15 5-7 7 7 7" />
        </svg>
      </button>
      <ol className="flex flex-1 gap-1.5" aria-label={`${QUESTION_STEPS.length}단계 중 ${Math.min(current + 1, QUESTION_STEPS.length)}단계`}>
        {QUESTION_STEPS.map((step, index) => (
          <li key={step} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <span className={`block h-full rounded-full bg-gradient-to-r from-brand to-brand-bright transition-[width] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] ${index <= current ? "w-full" : "w-0"}`} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function LoadError() {
  return (
    <div className="mx-auto max-w-xl rounded-card bg-white p-6 text-center">
      <p className="font-semibold">일정을 불러오지 못했어요</p>
      <p className="mt-1 text-sm text-sub">인터넷 연결을 확인하고 다시 시도해 주세요.</p>
      <button type="button" onClick={() => window.location.reload()} className="press mt-4 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white">
        다시 시도
      </button>
    </div>
  );
}
