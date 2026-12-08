import { SITE } from "@/lib/site";

interface AdSlotProps {
  /** 광고 위치 이름 (나중에 AdSense 광고 단위와 연결) */
  placement: "home-middle" | "exam-bottom";
}

/**
 * 광고 자리 표시. 지금은 꺼 두고(SITE.isAdsEnabled=false) 아무것도 그리지 않는다.
 * 켜면 레이아웃이 밀리지 않게 높이를 미리 잡아 둔 빈 칸만 그린다. AdSense 스크립트는 아직 넣지 않는다.
 */
export function AdSlot({ placement }: AdSlotProps) {
  if (!SITE.isAdsEnabled) return null;
  return (
    <aside
      aria-label="광고"
      data-ad-placement={placement}
      className="flex min-h-[100px] items-center justify-center rounded-xl border border-dashed border-zinc-300 text-xs text-zinc-400 dark:border-zinc-700"
    >
      광고
    </aside>
  );
}
