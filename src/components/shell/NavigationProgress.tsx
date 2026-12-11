"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** 이만큼 안에 넘어가면 막대를 보이지 않는다 (빠른 이동에 깜빡임만 남지 않게) */
const SHOW_DELAY_MS = 80;

/** 같은 사이트의 다른 페이지로 가는 일반 클릭인지 (새 탭·다운로드·같은 페이지 안 이동은 제외) */
function isPageNavigation(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const anchor = (event.target as Element | null)?.closest?.("a");
  if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return false;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

const currentLocation = () => window.location.pathname + window.location.search;

/**
 * 화면 맨 위 진행 막대. 링크를 누르면 바로 차오르기 시작하고(다음 페이지를 받는 동안 멈춘 것처럼 보이지 않게),
 * 주소가 바뀌면 끝까지 채우고 사라진다. 페이지 데이터는 누른 뒤 받으므로(미리 받기 끔) 그 사이를 메운다.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const location = query ? `${pathname}?${query}` : pathname;
  // 이동을 시작한 페이지 주소. 주소가 이것과 달라지면 도착한 것
  const [startedFrom, setStartedFrom] = useState<string | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    // Next 링크가 클릭을 가로채기(preventDefault) 전에 보려고 캡처 단계에서 듣는다
    const start = (event: MouseEvent) => {
      if (!isPageNavigation(event)) return;
      const from = currentLocation();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setStartedFrom((current) => (currentLocation() === from ? from : current)), SHOW_DELAY_MS);
    };
    document.addEventListener("click", start, true);
    return () => {
      document.removeEventListener("click", start, true);
      window.clearTimeout(timer);
    };
  }, []);

  if (startedFrom === null) return null;
  const isLoading = startedFrom === location;
  return (
    <div role="progressbar" aria-label="페이지 이동 중" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] print:hidden">
      <div
        key={isLoading ? "loading" : "finishing"}
        onAnimationEnd={() => !isLoading && setStartedFrom(null)}
        className={`h-full origin-left rounded-r-full bg-brand shadow-[0_0_8px_var(--color-brand)] ${isLoading ? "animate-nav-progress" : "animate-nav-finish"}`}
      />
    </div>
  );
}
