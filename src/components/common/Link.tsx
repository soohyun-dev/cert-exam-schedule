"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, FocusEvent, PointerEvent, TouchEvent } from "react";
import { announceNavigation } from "@/lib/navigation/navigationStart";

type LinkProps = ComponentProps<typeof NextLink>;

/** 링크 안에서 "이동 중"인지 (메뉴의 이동 중 표시용). next/link 직접 import는 린트가 막아 여기서 내보낸다 */
export { useLinkStatus } from "next/link";

/**
 * 사이트 전체 링크. 화면에 보이는 링크마다 다음 페이지 데이터를 미리 받는 Next 기본 동작(prefetch)을 끈다.
 * 켜 두면 페이지 하나 열 때 메뉴·목록 링크의 페이지 데이터를 수백 KB~1MB 더 받는다(대부분 안 누름).
 * 대신 손가락이 닿거나 마우스를 올린 링크 하나만 그 순간 미리 받아(누르기 직전 100~300ms), 눌렀을 때 바로 넘어가게 한다.
 */
export default function Link({ prefetch = false, href, onPointerEnter, onTouchStart, onFocus, onNavigate, ...props }: LinkProps) {
  const router = useRouter();
  const prefetchOnIntent = () => {
    if (prefetch !== false || typeof href !== "string" || !href.startsWith("/")) return;
    router.prefetch(href);
  };
  return (
    <NextLink
      prefetch={prefetch}
      href={href}
      onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => {
        prefetchOnIntent();
        onPointerEnter?.(event);
      }}
      onTouchStart={(event: TouchEvent<HTMLAnchorElement>) => {
        prefetchOnIntent();
        onTouchStart?.(event);
      }}
      onFocus={(event: FocusEvent<HTMLAnchorElement>) => {
        prefetchOnIntent();
        onFocus?.(event);
      }}
      // 진행 막대·로딩 화면은 실제 이동이 시작될 때만 (shell/NavigationProgress)
      onNavigate={(event) => {
        onNavigate?.(event);
        if (typeof href === "string") announceNavigation(href);
      }}
      {...props}
    />
  );
}
