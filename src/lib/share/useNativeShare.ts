"use client";

import { useState, useSyncExternalStore } from "react";

const FEEDBACK_MS = 2000;
const noSubscribe = () => () => {};

/**
 * 지금 페이지 공유. 휴대폰은 기기 공유 창(카톡·메시지 등), 공유 창이 없는 브라우저는 링크 복사.
 * 주소는 누른 시점의 location을 써서 배포 주소가 바뀌어도 맞는 링크가 나간다.
 */
export function useNativeShare(title: string, text: string) {
  const [isCopied, setIsCopied] = useState(false);
  const canUseSheet = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => true);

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

  return { share, isCopied, canUseSheet };
}
