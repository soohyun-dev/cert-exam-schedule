"use client";

import { useState } from "react";
import { loadKakao, shareToKakao } from "./kakao";

const metaContent = (property: string) => document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`)?.content ?? "";

/**
 * 카카오톡으로 지금 페이지 공유. 카드는 페이지의 공유 이미지(D-day 포함)와, 받는 사람이 무엇인지 바로 알게 다음 일정 한 줄을 쓴다.
 * 주소는 누른 시점의 location이라 배포 주소가 바뀌어도 맞다. SDK는 preload(손이 갈 때)부터 받는다.
 */
export function useKakaoShare(title: string, description: string) {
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
  return { preload, share, hasFailed };
}
