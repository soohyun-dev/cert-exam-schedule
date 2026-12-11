"use client";

import { useState, type CSSProperties } from "react";
import { EXAM_DAY_BASIS, EXAM_DAY_CHECKLIST } from "@/lib/checklist/examDay";

const RING_RADIUS = 26;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** 체크하면 위의 원이 차오르고, 다 체크하면 응원 문구 (기록은 저장하지 않음: 시험마다 새로 확인) */
export function ExamDayChecklist() {
  const [checked, setChecked] = useState<string[]>([]);
  const total = EXAM_DAY_CHECKLIST.length;
  const isDone = checked.length === total;
  const toggle = (id: string) => setChecked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-4 rounded-card p-5 transition-colors duration-300 ${isDone ? "bg-brand-soft" : "bg-white"}`}>
        <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden>
          <circle cx="32" cy="32" r={RING_RADIUS} fill="none" strokeWidth="6" className="stroke-line" />
          <circle
            cx="32"
            cy="32"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            className="stroke-brand transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - checked.length / total)}
          />
        </svg>
        <div aria-live="polite">
          <p className="num text-lg font-bold">
            {checked.length}/{total} 확인
          </p>
          <p key={String(isDone)} className={`text-sm ${isDone ? "animate-pop font-semibold text-brand-strong" : "text-sub"}`}>
            {isDone ? "준비 끝! 내일 시험 잘 보세요 🍀" : "하나씩 눌러서 확인해 보세요."}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {EXAM_DAY_CHECKLIST.map((item, index) => {
          const isChecked = checked.includes(item.id);
          return (
            <li key={item.id} className="stagger" style={{ "--i": index } as CSSProperties}>
              <label className={`press flex gap-3 rounded-card p-4 transition-colors ${isChecked ? "bg-brand-soft/60" : "bg-white"}`}>
                <input type="checkbox" checked={isChecked} onChange={() => toggle(item.id)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]" />
                <span>
                  <span className={`block font-semibold ${isChecked ? "text-sub line-through" : ""}`}>{item.title}</span>
                  <span className="mt-0.5 block text-sm text-sub">{item.detail}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="text-xs leading-relaxed text-sub">근거: {EXAM_DAY_BASIS}. 국가기술자격 공통 규정이고, 종목별 준비물(작업형 실기 공구 등)은 큐넷의 종목별 수험자 지참 준비물을 확인하세요.</p>
    </div>
  );
}
