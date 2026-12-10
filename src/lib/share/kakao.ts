"use client";

import { SITE } from "../site";

/*
 * 카카오톡 공유(무료 공식 SDK). 종목 페이지 무게를 늘리지 않게 SDK는 버튼에 손이 갈 때(가리키기·터치·포커스) 받는다.
 * 버전을 고정하고 무결성 해시로 받은 파일이 바뀌지 않았는지 확인한다(버전을 올리면 해시도 다시 계산).
 */
const SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js";
const SDK_INTEGRITY = "sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj";

interface KakaoLink {
  mobileWebUrl: string;
  webUrl: string;
}

/** 공유 이미지(OG) 크기. 알려 주지 않으면 카카오톡이 정사각형에 가깝게 잘라 제목·D-day가 잘린다 */
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;

export interface KakaoFeed {
  title: string;
  description: string;
  imageUrl: string;
  link: KakaoLink;
  buttonTitle: string;
}

interface KakaoSdk {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    sendDefault(options: {
      objectType: "feed";
      content: { title: string; description: string; imageUrl: string; imageWidth: number; imageHeight: number; link: KakaoLink };
      buttons: { title: string; link: KakaoLink }[];
    }): void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

let loading: Promise<KakaoSdk> | null = null;

/** SDK를 한 번만 받아 초기화한다 */
export function loadKakao(): Promise<KakaoSdk> {
  loading ??= new Promise<KakaoSdk>((resolve, reject) => {
    const script = Object.assign(document.createElement("script"), {
      src: SDK_URL,
      integrity: SDK_INTEGRITY,
      crossOrigin: "anonymous",
      async: true,
    });
    script.onload = () => {
      const kakao = window.Kakao;
      if (!kakao) return reject(new Error("카카오 SDK를 불러오지 못했습니다"));
      if (!kakao.isInitialized()) kakao.init(SITE.kakaoJsKey);
      resolve(kakao);
    };
    script.onerror = () => {
      loading = null;
      reject(new Error("카카오 SDK를 불러오지 못했습니다"));
    };
    document.head.append(script);
  });
  return loading;
}

export async function shareToKakao({ title, description, imageUrl, link, buttonTitle }: KakaoFeed): Promise<void> {
  const kakao = await loadKakao();
  kakao.Share.sendDefault({
    objectType: "feed",
    content: { title, description, imageUrl, imageWidth: OG_IMAGE_WIDTH, imageHeight: OG_IMAGE_HEIGHT, link },
    buttons: [{ title: buttonTitle, link }],
  });
}
