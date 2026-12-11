"use client";

import Link from "@/components/common/Link";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useState } from "react";
import { GradeFilter } from "@/components/calendar/GradeFilter";
import { TECHNICAL_GRADES, type Grade } from "@/lib/data/types";
import { formatCount, formatRate } from "@/lib/stats/format";
import {
  MIN_EXAMINEES_FOR_PASS_RATE,
  rankingBarRatio,
  sortRanking,
  type RankingEntry,
  type RankingOrder,
} from "@/lib/stats/ranking";
import { ChangeText } from "./ChangeText";

/** 처음 보여줄 줄 수. 더 보기를 누를 때마다 같은 수만큼 늘린다 */
const PAGE_SIZE = 50;

const ORDERS: { order: RankingOrder; label: string }[] = [
  { order: "examinees", label: "응시자 많은 순" },
  { order: "passRateHigh", label: "합격률 높은 순" },
  { order: "passRateLow", label: "합격률 낮은 순" },
];

/** 응시자·합격률 순위표. 오늘 날짜와 무관해 서버에서도 같은 화면을 그린다 */
export function RankingBoard({ entries }: { entries: RankingEntry[] }) {
  const [order, setOrder] = useState<RankingOrder>("examinees");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const sorted = sortRanking(entries, order, grade);
  const maxExaminees = Math.max(0, ...sorted.map((entry) => entry.examinees));
  const visible = sorted.slice(0, visibleCount);
  const resetPaging =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setVisibleCount(PAGE_SIZE);
    };

  return (
    // 넓은 화면에서 표가 끝까지 늘어나면 종목명과 숫자가 멀어져 읽기 어렵다 → 폭 제한
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl
          label="정렬 기준"
          options={ORDERS.map(({ order: value, label }) => ({ value, label }))}
          value={order}
          onChange={resetPaging(setOrder)}
          className="lg:w-[420px]"
        />
        <GradeFilter value={grade} onChange={resetPaging(setGrade)} grades={TECHNICAL_GRADES} />
      </div>
      {order !== "examinees" && (
        <p className="text-xs text-sub">
          최종(실기) 합격률 기준, 응시자 {MIN_EXAMINEES_FOR_PASS_RATE}명 이상인
          종목만 비교합니다.
        </p>
      )}

      <div className="overflow-hidden rounded-card bg-white">
        <div
          className={`${ROW_GRID} hidden border-b border-line py-3 text-xs font-medium text-sub lg:grid`}
          aria-hidden
        >
          <span className="text-center">순위</span>
          <span>종목</span>
          {/* 막대는 정렬 기준(응시자 수·최종 합격률)을 그대로 보여 주므로 따로 제목을 달지 않는다 */}
          <span />
          <span className="text-right">필기 합격률</span>
          <span className="text-right">최종 합격률</span>
          <span className="text-right">응시자</span>
        </div>
        <ol className="divide-y divide-line" data-testid="ranking">
          {visible.map((entry, index) => (
            <RankingRow key={entry.jmCd} rank={index + 1} entry={entry} barRatio={rankingBarRatio(entry, order, maxExaminees)} />
          ))}
        </ol>
      </div>

      {sorted.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="w-full rounded-card bg-white py-2.5 text-sm font-medium hover:bg-canvas"
        >
          {Math.min(PAGE_SIZE, sorted.length - visibleCount)}개 더 보기 (
          {visibleCount}/{sorted.length})
        </button>
      )}
    </div>
  );
}

/** 넓은 화면에선 정렬 기준 막대와 합격률을 따로 열로 */
const ROW_GRID =
  "items-center gap-3 px-4 lg:grid-cols-[3rem_minmax(8rem,14rem)_minmax(0,1fr)_6rem_6rem_8rem] lg:px-6";

const TOP_RANK_BADGE = "bg-brand text-white";

function RankingRow({ rank, entry, barRatio }: { rank: number; entry: RankingEntry; barRatio: number }) {
  const isTop3 = rank <= 3;
  return (
    <li className={`${ROW_GRID} flex py-3.5 lg:grid`}>
      <span className="flex w-8 shrink-0 justify-center lg:w-auto">
        <span
          className={`num flex h-8 min-w-8 items-center justify-center rounded-full px-1 text-[15px] font-bold ${isTop3 ? TOP_RANK_BADGE : "text-sub"}`}
        >
          {rank}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={`/exam/${entry.slug}`}
          className="block truncate font-semibold hover:text-brand-strong"
        >
          {entry.name}
        </Link>
        <p className="num text-xs text-sub">
          {entry.grade}
          <span className="lg:hidden">
            {" "}
            · <span className="whitespace-nowrap">필기 합격률 {formatRate(entry.writtenPassRate)}</span> ·{" "}
            <span className="whitespace-nowrap">최종 {formatRate(entry.practicalPassRate)}</span>
          </span>
        </p>
      </div>
      <span className="hidden h-2 rounded-full bg-canvas lg:block" aria-hidden>
        <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round(barRatio * 1000) / 10}%` }} />
      </span>
      <span className="num hidden text-right text-sm lg:block">
        {formatRate(entry.writtenPassRate)}
      </span>
      <span className="num hidden text-right text-sm font-semibold lg:block">
        {formatRate(entry.practicalPassRate)}
      </span>
      <div className="shrink-0 text-right">
        <p className="num text-sm font-bold">{formatCount(entry.examinees)}</p>
        <p className="flex items-center justify-end gap-1 text-xs text-sub">
          {entry.basis} 응시
          <ChangeText
            current={entry.examinees}
            previous={entry.previousExaminees}
          />
        </p>
      </div>
    </li>
  );
}
