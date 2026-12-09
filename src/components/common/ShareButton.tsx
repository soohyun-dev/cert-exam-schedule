"use client";

import { useState } from "react";

const FEEDBACK_MS = 2000;

interface ShareButtonProps {
  title: string;
  text: string;
}

/**
 * 지금 페이지 공유. 휴대폰은 기기 공유 창(카톡·메시지 등), 공유 창이 없는 브라우저는 링크 복사.
 * 주소는 누른 시점의 location을 써서 배포 주소가 바뀌어도 맞는 링크가 나간다.
 */
export function ShareButton({ title, text }: ShareButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // 사용자가 공유 창을 닫아도 오류로 다루지 않는다
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), FEEDBACK_MS);
  };

  return (
    <button
      type="button"
      onClick={share}
      className="press inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 text-sm font-bold sm:px-4 text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
      </svg>
      {/* 좁은 화면은 아이콘만 (스크린리더에는 "공유"), 복사 알림은 항상 글자로 */}
      <span aria-live="polite" className={isCopied ? "" : "sr-only sm:not-sr-only"}>
        {isCopied ? "링크 복사됨" : "공유"}
      </span>
    </button>
  );
}
