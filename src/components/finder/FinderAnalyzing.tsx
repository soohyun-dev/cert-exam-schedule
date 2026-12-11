"use client";

import { useEffect, useState } from "react";

/** 차례로 바뀌는 안내 문구 (연출 시간 동안 한 번씩) */
const MESSAGES = ["회차 일정을 살펴보는 중", "준비 기간을 맞춰 보는 중", "딱 맞는 회차를 고르는 중"];

/*
 * 추천을 고르는 짧은 연출: 과녁이 퍼져 나가고 점이 궤도를 돈다.
 * 계산은 즉시 끝나지만, 결과가 갑자기 바뀌어 보이지 않게 잠깐 "고르는 중"을 보여 준다.
 */
export function FinderAnalyzing({ name, durationMs, onDone }: { name: string; durationMs: number; onDone: () => void }) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const step = durationMs / MESSAGES.length;
    const ticker = window.setInterval(() => setMessageIndex((index) => Math.min(index + 1, MESSAGES.length - 1)), step);
    const done = window.setTimeout(onDone, durationMs);
    return () => {
      window.clearInterval(ticker);
      window.clearTimeout(done);
    };
    // onDone은 부모가 매번 새로 만들어도 연출을 다시 시작하지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  return (
    <section className="flex flex-col items-center py-16 text-center" aria-live="polite" aria-busy="true">
      <div className="relative flex h-28 w-28 items-center justify-center" aria-hidden>
        <span className="absolute inset-0 animate-ring rounded-full bg-brand/25" />
        <span className="absolute inset-0 animate-ring rounded-full bg-brand/20 [animation-delay:0.5s]" />
        <span className="absolute inset-3 animate-orbit">
          <span className="absolute top-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-brand-bright shadow-[0_0_12px_var(--color-brand-bright)]" />
        </span>
        <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-[0_8px_30px_rgba(15,23,20,0.12)]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-8 w-8 text-brand-strong">
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="12" cy="12" r="0.8" fill="currentColor" />
          </svg>
        </span>
      </div>
      <p className="mt-8 text-[13px] font-semibold text-brand-strong">{name}</p>
      <p key={messageIndex} className="mt-1 animate-fade-up text-lg font-bold">
        {MESSAGES[messageIndex]}
      </p>
    </section>
  );
}
