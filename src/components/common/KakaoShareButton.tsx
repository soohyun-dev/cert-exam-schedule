"use client";

import { useState } from "react";
import { loadKakao, shareToKakao } from "@/lib/share/kakao";

const metaContent = (property: string) => document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`)?.content ?? "";

/**
 * 카카오톡으로 지금 페이지 공유. 카드는 페이지의 공유 이미지(D-day 포함)와, 받는 사람이 무엇인지 바로 알게 다음 일정 한 줄을 쓴다.
 * 주소는 누른 시점의 location이라 배포 주소가 바뀌어도 맞다.
 */
export function KakaoShareButton({ title, description }: { title: string; description: string }) {
  const [hasFailed, setHasFailed] = useState(false);
  const preload = () => {
    loadKakao().catch(() => {});
  };
  const share = async () => {
    const url = window.location.href.split("#")[0];
    try {
      await shareToKakao({
        title,
        description: description || metaContent("og:description"),
        imageUrl: metaContent("og:image"),
        link: { mobileWebUrl: url, webUrl: url },
        buttonTitle: "일정 보기",
      });
      setHasFailed(false);
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      onPointerEnter={preload}
      onTouchStart={preload}
      onFocus={preload}
      className="press inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2.5 text-sm font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas sm:px-4"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
        <path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9L6.5 20l3.6-2.4c.6.1 1.2.1 1.9.1 5 0 9-3.1 9-6.9S17 4 12 4Z" />
      </svg>
      <span aria-live="polite">{hasFailed ? "다시 시도" : "카톡 공유"}</span>
    </button>
  );
}
