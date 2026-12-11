import type { IsoDate } from "@/lib/data/types";
import { formatShortDate } from "@/lib/schedule/date";

export interface SummaryTile {
  /** 보여 줄 아래 목록 섹션 id */
  targetId: string;
  label: string;
  count: number | null;
  caption: string;
}

/**
 * 오늘 기준 숫자 요약이자 아래 목록의 탭: 누르면 그 목록 하나만 아래에 보여 준다(같은 숫자를 두 번 보여 주지 않게).
 * count가 null이면(날짜 계산 전) 자리표시
 */
export function SummaryTiles({
  tiles,
  today,
  activeId,
  onSelect,
}: {
  tiles: SummaryTile[];
  today: IsoDate | null;
  activeId: string | null;
  onSelect(targetId: string): void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center justify-between px-1">
        <span className="text-[15px] font-bold">오늘 한눈에</span>
        {today ? (
          <span className="num text-[13px] text-sub">
            {formatShortDate(today)} 기준
          </span>
        ) : (
          <span className="skeleton h-4 w-20 rounded" aria-hidden />
        )}
      </p>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3 xl:flex-1 xl:grid-cols-1">
        {tiles.map((tile) => (
          <li key={tile.targetId}>
            <button
              type="button"
              aria-pressed={tile.targetId === activeId}
              aria-controls={tile.targetId}
              onClick={() => onSelect(tile.targetId)}
              className="press flex h-full w-full flex-col justify-between gap-2 rounded-card bg-white p-4 text-left ring-brand transition-[box-shadow,background-color] duration-200 hover:bg-white/70 aria-pressed:bg-brand-soft aria-pressed:ring-2 sm:p-5 xl:flex-row xl:items-center"
            >
              <span>
                <span className="block text-[13px] font-semibold text-sub sm:text-sm">
                  {tile.label}
                </span>
                <span className="mt-1 hidden text-xs text-sub sm:block">
                  {tile.caption}
                </span>
              </span>
              {tile.count === null ? (
                <span className="skeleton h-9 w-12 rounded-lg" aria-hidden />
              ) : (
                <span className="num text-[26px] leading-none font-bold text-ink sm:text-[32px]">
                  {tile.count}
                  <span className="ml-0.5 text-base font-semibold text-sub">
                    건
                  </span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
