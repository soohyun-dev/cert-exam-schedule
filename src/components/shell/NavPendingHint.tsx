"use client";

import { useLinkStatus } from "@/components/common/Link";

/**
 * 메뉴 링크 안에 넣는 "이동 중" 표시: 누른 메뉴의 아이콘 자리에 작은 회전 고리가 겹친다.
 * 아이콘에서 사방 2px씩 넓혀 아이콘과 같은 중심에 둔다(고정 크기면 아이콘보다 커서 한쪽으로 밀림).
 * 늘 그려 두고 투명도만 바꿔 레이아웃이 밀리지 않는다.
 */
export function NavPendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute -inset-0.5 rounded-full border-2 border-brand/25 border-t-brand transition-opacity duration-150 ${pending ? "animate-spin opacity-100" : "opacity-0"}`}
    />
  );
}
