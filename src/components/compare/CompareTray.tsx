"use client";

import Link from "@/components/common/Link";
import { usePathname } from "next/navigation";
import { compareHrefOf } from "@/lib/compare/basket";
import { MAX_COMPARE } from "@/lib/compare/compare";
import { useCompareBasket } from "@/lib/compare/useCompareBasket";

const COMPARE_PATH = "/compare";

/**
 * 비교함: 종목 페이지에서 담은 종목(최대 3개)을 화면 아래에 띄워 두고 한 번에 비교로 넘긴다.
 * 모바일은 하단 탭바 바로 위, 데스크톱은 사이드바 오른쪽 본문 아래. 비교 페이지에선 숨긴다.
 */
export function CompareTray() {
  const pathname = usePathname();
  const { items, toggle, clear } = useCompareBasket();
  if (items.length === 0 || pathname.startsWith(COMPARE_PATH)) return null;

  const canCompare = items.length >= 2;
  return (
    <>
      {/* 고정된 비교함이 페이지 끝 내용을 가리지 않게 같은 높이만큼 자리를 둔다 */}
      <div aria-hidden className="h-20 lg:hidden" />
      <aside
        aria-label="비교함"
        className="fixed print:hidden inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 animate-rise rounded-card bg-white px-3 py-2.5 shadow-[0_12px_32px_rgba(16,24,20,0.16)] lg:right-6 lg:bottom-6 lg:left-auto lg:w-[26rem] lg:p-3"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold">
            비교함 <span className="num text-sub">{items.length}/{MAX_COMPARE}</span>
          </p>
          <button type="button" onClick={clear} className="text-xs font-semibold text-sub hover:text-ink hover:underline">
            비우기
          </button>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pr-3 [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] [scrollbar-width:none]">
            {items.map((item) => (
              <li key={item.slug} className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-canvas py-0.5 pr-0.5 pl-2.5 text-[13px] font-medium">
                {item.name}
                <button
                  type="button"
                  onClick={() => toggle(item)}
                  aria-label={`${item.name} 비교함에서 빼기`}
                  className="grid h-6 w-6 place-items-center rounded-full text-sub hover:bg-line hover:text-ink"
                >
                  <span aria-hidden>×</span>
                </button>
              </li>
            ))}
          </ul>
          <Link
            href={compareHrefOf(items.map((item) => item.slug))}
            className="press shrink-0 rounded-full bg-brand px-4 py-2 text-[13px] font-bold whitespace-nowrap text-white hover:bg-brand-strong"
          >
            {canCompare ? `${items.length}개 비교` : "더 고르기"}
          </Link>
        </div>
      </aside>
    </>
  );
}
