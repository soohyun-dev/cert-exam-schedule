"use client";

import { useLinkStatus } from "@/components/common/Link";

/**
 * 메뉴 링크 안에 넣는 "이동 중" 표시: 누른 메뉴의 아이콘 자리에 작은 회전 고리가 겹친다.
 * 크기를 늘 잡아 두고 투명도만 바꿔 레이아웃이 밀리지 않는다.
 */
export function NavPendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 m-auto size-7 rounded-full border-2 border-brand/25 border-t-brand transition-opacity duration-150 ${pending ? "animate-spin opacity-100" : "opacity-0"}`}
    />
  );
}
