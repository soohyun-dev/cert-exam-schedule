"use client";

import { useSyncExternalStore } from "react";
import { LARGE, TEXT_SIZE_KEY } from "@/lib/ui/textSize";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const isLarge = () => document.documentElement.dataset.textSize === LARGE;

function setLarge(next: boolean) {
  if (next) document.documentElement.dataset.textSize = LARGE;
  else delete document.documentElement.dataset.textSize;
  try {
    if (next) localStorage.setItem(TEXT_SIZE_KEY, LARGE);
    else localStorage.removeItem(TEXT_SIZE_KEY);
  } catch {
    // 저장이 막힌 브라우저는 이번 화면에서만
  }
  listeners.forEach((listener) => listener());
}

/** 큰 글씨 보기 켜기·끄기 ('가' 버튼). 켜면 글자가 커지고 버튼이 채워진다 */
export function TextSizeButton({ className = "" }: { className?: string }) {
  const isOn = useSyncExternalStore(subscribe, isLarge, () => false);
  return (
    <button
      type="button"
      onClick={() => setLarge(!isOn)}
      aria-pressed={isOn}
      aria-label="큰 글씨로 보기"
      title="큰 글씨로 보기"
      className={`press flex size-10 items-center justify-center rounded-xl text-[17px] font-bold transition-colors ${isOn ? "bg-brand-soft text-brand-strong" : "text-ink hover:bg-canvas"} ${className}`}
    >
      <span key={String(isOn)} className="animate-pop">
        가<span className="align-super text-[10px]">{isOn ? "−" : "+"}</span>
      </span>
    </button>
  );
}
