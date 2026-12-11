"use client";

import { MENU_ITEM, Popover } from "@/components/common/Popover";
import { useNativeShare } from "@/lib/share/useNativeShare";
import { useKakaoShare } from "@/lib/share/useKakaoShare";

const OUTLINE_BUTTON = "press inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas";

interface ExamShareMenuProps {
  title: string;
  text: string;
  /** 카톡 카드에 쓸 다음 일정 한 줄 */
  kakaoDescription: string;
}

/** 종목 머리의 공유 버튼 하나: 카카오톡 / 다른 앱·링크 복사 */
export function ExamShareMenu({ title, text, kakaoDescription }: ExamShareMenuProps) {
  const kakao = useKakaoShare(title, kakaoDescription);
  const native = useNativeShare(title, text);

  return (
    <Popover
      label="공유"
      onOpen={kakao.preload}
      triggerClassName={OUTLINE_BUTTON}
      trigger={
        <>
          <ShareIcon />
          <span aria-live="polite">{native.isCopied ? "링크 복사됨" : kakao.hasFailed ? "다시 시도" : "공유"}</span>
        </>
      }
    >
      {(close) => (
        <>
          <button type="button" className={MENU_ITEM} onClick={() => (close(), kakao.share())}>
            <KakaoIcon />
            카카오톡으로 공유
          </button>
          <button type="button" className={MENU_ITEM} onClick={() => (close(), native.share())}>
            <ShareIcon />
            {native.canUseSheet ? "다른 앱으로 공유" : "링크 복사"}
          </button>
        </>
      )}
    </Popover>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

function KakaoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
      <path d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9L6.5 20l3.6-2.4c.6.1 1.2.1 1.9.1 5 0 9-3.1 9-6.9S17 4 12 4Z" />
    </svg>
  );
}
