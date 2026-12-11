"use client";

import { useState } from "react";
import { POSTER_SIZE_RATIO } from "./posterSize";

/*
 * 포스터 이미지: 받는 동안 같은 비율의 자리표시(반짝임), 다 받으면 살짝 떠오르며 나타난다.
 * 크기를 미리 잡아 두어 레이아웃이 밀리지 않는다(CLS 없음).
 */
export function PosterPreview({ src, alt }: { src: string; alt: string }) {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <div className="relative mx-auto w-full max-w-[540px] overflow-hidden rounded-card bg-white shadow-[0_24px_60px_rgba(15,23,20,0.12)] print:max-w-none print:rounded-none print:shadow-none" style={{ aspectRatio: POSTER_SIZE_RATIO }}>
      {!isLoaded && <div className="skeleton absolute inset-0" aria-hidden />}
      {/* eslint-disable-next-line @next/next/no-img-element -- 빌드 때 만든 정적 이미지라 최적화 서버가 없다 */}
      <img
        src={src}
        alt={alt}
        width={1080}
        height={1350}
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        ref={(image) => {
          // 캐시에서 바로 뜬 이미지는 onLoad보다 먼저 끝나 있을 수 있다
          if (image?.complete && !isLoaded) setIsLoaded(true);
        }}
        className={`relative h-full w-full transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${isLoaded ? "opacity-100" : "translate-y-3 scale-[0.98] opacity-0"}`}
      />
    </div>
  );
}
