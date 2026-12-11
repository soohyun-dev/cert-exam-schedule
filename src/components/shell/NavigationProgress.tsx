"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PageLoading } from "./PageLoading";
import { NAVIGATION_START_EVENT, isOtherPage } from "@/lib/navigation/navigationStart";

/** 이만큼 안에 넘어가면 막대를 보이지 않는다 (빠른 이동에 깜빡임만 남지 않게) */
const SHOW_DELAY_MS = 80;

/** 이동 중 html에 다는 속성 (globals.css가 본문을 shell/PageLoading으로 바꿈) */
const PENDING_ATTRIBUTE = "data-nav-pending";

const currentLocation = () => window.location.pathname + window.location.search;

/**
 * 화면 맨 위 진행 막대. 공용 Link가 이동을 시작하면(navigationStart) 바로 차오르기 시작하고(다음 페이지를 받는 동안 멈춘 것처럼 보이지 않게),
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
    const start = (event: Event) => {
      const href = (event as CustomEvent<string>).detail;
      if (!isOtherPage(href, new URL(window.location.href))) return;
      const from = currentLocation();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setStartedFrom((current) => (currentLocation() === from ? from : current)), SHOW_DELAY_MS);
    };
    window.addEventListener(NAVIGATION_START_EVENT, start);
    return () => {
      window.removeEventListener(NAVIGATION_START_EVENT, start);
      window.clearTimeout(timer);
    };
  }, []);

  const isLoading = startedFrom === location;

  // 기다리는 동안 본문을 로딩 화면으로 (globals.css). 긴 페이지 아래에서 눌러도 보이게 맨 위로
  useEffect(() => {
    if (!isLoading) return;
    document.documentElement.setAttribute(PENDING_ATTRIBUTE, "");
    window.scrollTo(0, 0);
    return () => document.documentElement.removeAttribute(PENDING_ATTRIBUTE);
  }, [isLoading]);

  if (startedFrom === null) return null;
  const main = isLoading ? document.querySelector("main") : null;
  return (
    <>
      {main && createPortal(<PageLoading />, main)}
      <div role="progressbar" aria-label="페이지 이동 중" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] print:hidden">
      <div
        key={isLoading ? "loading" : "finishing"}
        onAnimationEnd={() => !isLoading && setStartedFrom(null)}
        className={`h-full origin-left rounded-r-full bg-brand shadow-[0_0_8px_var(--color-brand)] ${isLoading ? "animate-nav-progress" : "animate-nav-finish"}`}
        />
      </div>
    </>
  );
}
