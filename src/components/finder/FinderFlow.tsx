"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ExamRound } from "@/lib/data/types";
import { useFavoriteSchedules } from "@/lib/favorites/useFavoriteSchedules";
import type { FinderAnswers, PrepMonths, StartStage, Timing } from "@/lib/finder/recommend";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { useSearchIndex } from "@/lib/search/useSearchIndex";
import { FinderResult } from "./FinderResult";
import { FinderSkeleton } from "./FinderSkeleton";
import { StepPrep, StepQualification, StepTiming } from "./FinderSteps";

/*
 * 내 시험 일정 찾기: 한 화면에 질문 하나(종목 → 시기 → 준비 기간 → 추천).
 * 고르면 바로 다음으로 넘어가고, 위의 진행 막대와 "이전"으로 언제든 돌아간다.
 * 데이터는 정적 색인 두 개(종목 목록·전 종목 일정)를 페이지에 들어오자마자 받아 두어 단계 사이에 기다림이 없게 한다.
 */
type Step = "qualification" | "timing" | "prep" | "result";
const QUESTION_STEPS: Step[] = ["qualification", "timing", "prep"];

export function FinderFlow() {
  const today = useSeoulToday();
  const index = useSearchIndex(true);
  const schedules = useFavoriteSchedules(true);
  // 종목 페이지에서 "내 회차 찾기"로 오면 종목을 미리 골라 둔다 (?exam=slug)
  const presetSlug = useSearchParams().get("exam");
  const [slug, setSlug] = useState<string | null>(presetSlug);
  const [step, setStep] = useState<Step>(presetSlug ? "timing" : "qualification");
  const [startStage, setStartStage] = useState<StartStage>(0);
  const [timing, setTiming] = useState<Timing | null>(null);
  const [prepMonths, setPrepMonths] = useState<PrepMonths | null>(null);

  if (!today || index.state === "loading" || schedules.state === "loading") return <FinderSkeleton />;
  if (index.state === "error" || schedules.state === "error") return <LoadError />;

  const item = index.data.find((candidate) => candidate.slug === slug) ?? null;
  const rounds: ExamRound[] = item ? schedules.roundsOf(item.slug) : [];
  const stepNumber = QUESTION_STEPS.indexOf(step);
  const goBack = () => setStep(QUESTION_STEPS[Math.max(0, (stepNumber === -1 ? QUESTION_STEPS.length : stepNumber) - 1)]);
  const restart = () => {
    setTiming(null);
    setPrepMonths(null);
    setStep("qualification");
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Progress current={step === "result" ? QUESTION_STEPS.length : stepNumber} onBack={step === "qualification" ? null : goBack} />
      {/* 단계가 바뀔 때마다 새로 올라오게 key로 다시 그린다 */}
      <div key={`${step}-${slug}`} className="animate-step-in">
        {step === "qualification" && (
          <StepQualification
            items={index.data}
            selectedSlug={slug}
            onSelect={(picked: SearchItem) => {
              setSlug(picked.slug);
              setStartStage(0);
              setTiming(null);
              setStep("timing");
            }}
          />
        )}
        {step === "timing" && item && (
          <StepTiming
            item={item}
            rounds={rounds}
            today={today}
            startStage={startStage}
            onStartStage={setStartStage}
            onSelect={(picked) => {
              setTiming(picked);
              setStep("prep");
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
              setStep("result");
            }}
          />
        )}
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
            <span className={`block h-full rounded-full bg-brand transition-[width] duration-500 ease-out ${index <= current ? "w-full" : "w-0"}`} />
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
