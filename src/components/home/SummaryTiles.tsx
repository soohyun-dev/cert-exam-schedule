import type { IsoDate } from "@/lib/data/types";
import { formatShortDate } from "@/lib/schedule/date";

export interface SummaryTile {
  /** 이동할 섹션 id */
  targetId: string;
  label: string;
  count: number | null;
  caption: string;
}

/** 오늘 기준 숫자 요약. count가 null이면(날짜 계산 전) 자리표시 */
export function SummaryTiles({
  tiles,
  today,
}: {
  tiles: SummaryTile[];
  today: IsoDate | null;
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
            <a
              href={`#${tile.targetId}`}
              className="press flex h-full flex-col justify-between gap-2 rounded-card bg-white p-4 hover:bg-white/70 sm:p-5 xl:flex-row xl:items-center"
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
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
