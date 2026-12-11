"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/common/Link";

/*
 * 홈 안내 시트: "내 시험 일정 찾기"를 알린다.
 * 검색 순위에 불리한 "본문을 가리는 팝업"이 되지 않게 배경을 막지 않고 화면 아래 일부만 쓰며,
 * 첫 화면이 다 그려진 뒤 잠깐 있다가 올라온다(사용자 결정 2026-12-11: 가운데 모달 대신 아래 시트).
 * "다시 보지 않기"는 이 브라우저에 영구히, "닫기"는 이번 방문(탭) 동안만 기억한다.
 * 첫 방문엔 띄우지 않고 두 번째 방문부터(사용자 결정 2026-12-11). 홈 상단 알림은 한 번에 하나만이라
 * 합격발표 배너나 접수 마감 임박이 있는 날엔 띄우지 않는다(isSuppressed).
 * 본문의 등장 애니메이션(transform) 안에서도 화면 기준으로 고정되도록 body에 포털로 그린다.
 */
export const FINDER_PROMO_KEY = "cert-exam-schedule:finder-promo:v1";
const VISITS_KEY = "cert-exam-schedule:visits:v1";
const VISIT_COUNTED = "counted";
const HIDDEN = "hidden";
/** 몇 번째 방문부터 보여 줄지 */
const SHOW_FROM_VISIT = 2;
/** 첫 화면을 다 본 뒤에 올라오게 */
const SHOW_DELAY_MS = 1200;

type Phase = "waiting" | "open" | "closing" | "closed";

function isDismissed(): boolean {
  try {
    return localStorage.getItem(FINDER_PROMO_KEY) === HIDDEN || sessionStorage.getItem(FINDER_PROMO_KEY) === HIDDEN;
  } catch {
    return true;
  }
}

/** 홈 방문 수. 같은 탭 안에서 다시 홈에 와도 한 번으로 센다 */
function countVisit(): number {
  try {
    const visits = Number(localStorage.getItem(VISITS_KEY)) || 0;
    if (sessionStorage.getItem(VISITS_KEY) === VISIT_COUNTED) return visits;
    sessionStorage.setItem(VISITS_KEY, VISIT_COUNTED);
    localStorage.setItem(VISITS_KEY, String(visits + 1));
    return visits + 1;
  } catch {
    return 0;
  }
}

function remember(storage: Storage) {
  try {
    storage.setItem(FINDER_PROMO_KEY, HIDDEN);
  } catch {
    // 저장이 막힌 브라우저(사생활 보호 모드 등)는 이번 화면에서만 닫는다
  }
}

export function FinderPromo({ isSuppressed }: { isSuppressed: boolean }) {
  const [phase, setPhase] = useState<Phase>("waiting");

  useEffect(() => {
    const visits = countVisit();
    if (isSuppressed || isDismissed() || visits < SHOW_FROM_VISIT) return;
    const timer = window.setTimeout(() => setPhase("open"), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isSuppressed]);

  useEffect(() => {
    if (phase !== "open") return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && close(sessionStorage);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [phase]);

  function close(storage: Storage) {
    remember(storage);
    setPhase("closing");
  }

  if (phase === "waiting" || phase === "closed") return null;

  return createPortal(
    <aside
      role="dialog"
      aria-labelledby="finder-promo-title"
      onAnimationEnd={() => phase === "closing" && setPhase("closed")}
      className={`fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] bg-white px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-8px_40px_rgba(15,23,20,0.14)] print:hidden md:inset-x-auto md:right-6 md:bottom-6 md:w-[380px] md:rounded-card md:pt-6 ${phase === "closing" ? "animate-sheet-out" : "animate-sheet-in"}`}
    >
      <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-line md:hidden" aria-hidden />
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-strong" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="12" cy="12" r="0.8" fill="currentColor" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-brand-strong">새 기능</p>
          <h2 id="finder-promo-title" className="mt-0.5 text-lg leading-snug font-bold">
            나에게 맞는 시험 일정,
            <br />
            질문 3개로 찾아 드려요
          </h2>
          <p className="mt-1.5 text-sm text-sub">자격증과 준비 기간만 고르면 볼 수 있는 회차와 접수일을 알려 드려요.</p>
        </div>
      </div>
      <Link href="/finder" onClick={() => remember(sessionStorage)} className="press mt-5 block w-full rounded-full bg-brand py-3.5 text-center font-bold text-white hover:bg-brand-strong">
        내 일정 찾아보기
      </Link>
      <div className="mt-2 flex items-center justify-center text-sm text-sub">
        <button type="button" onClick={() => close(localStorage)} className="rounded-full px-4 py-2.5 hover:text-ink">
          다시 보지 않기
        </button>
        <span className="h-3 w-px bg-line" aria-hidden />
        <button type="button" onClick={() => close(sessionStorage)} className="rounded-full px-4 py-2.5 hover:text-ink">
          닫기
        </button>
      </div>
    </aside>,
    document.body,
  );
}
