"use client";

import Link from "next/link";
import { useState } from "react";
import { GradeFilter } from "@/components/calendar/GradeFilter";
import type { Grade } from "@/lib/data/types";
import { formatCount, formatRate } from "@/lib/stats/format";
import { MIN_EXAMINEES_FOR_PASS_RATE, sortRanking, type RankingEntry, type RankingOrder } from "@/lib/stats/ranking";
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
  const visible = sorted.slice(0, visibleCount);
  const resetPaging = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="정렬 기준" className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-zinc-200">
        {ORDERS.map(({ order: value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={order === value}
            onClick={() => resetPaging(setOrder)(value)}
            className={`flex-1 rounded-lg px-2 py-2 text-sm font-semibold ${order === value ? "bg-emerald-700 text-white" : "text-zinc-600 hover:bg-zinc-50"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <GradeFilter value={grade} onChange={resetPaging(setGrade)} />
      {order !== "examinees" && (
        <p className="text-xs text-zinc-500">최종(실기) 합격률 기준, 응시자 {MIN_EXAMINEES_FOR_PASS_RATE}명 이상인 종목만 비교합니다.</p>
      )}

      <ol className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white" data-testid="ranking">
        {visible.map((entry, index) => (
          <RankingRow key={entry.jmCd} rank={index + 1} entry={entry} />
        ))}
      </ol>

      {sorted.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 text-sm font-medium hover:bg-zinc-50"
        >
          {Math.min(PAGE_SIZE, sorted.length - visibleCount)}개 더 보기 ({visibleCount}/{sorted.length})
        </button>
      )}
    </div>
  );
}

function RankingRow({ rank, entry }: { rank: number; entry: RankingEntry }) {
  const isTop3 = rank <= 3;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className={`w-8 shrink-0 text-center text-lg font-extrabold ${isTop3 ? "text-emerald-700" : "text-zinc-500"}`}>{rank}</span>
      <div className="min-w-0 flex-1">
        <Link href={`/exam/${entry.slug}`} className="block truncate font-semibold hover:underline">
          {entry.name}
        </Link>
        <p className="text-xs text-zinc-500">
          {entry.grade} · 필기 합격률 {formatRate(entry.writtenPassRate)} · 최종 {formatRate(entry.practicalPassRate)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-bold tabular-nums">{formatCount(entry.examinees)}</p>
        <p className="flex items-center justify-end gap-1 text-xs text-zinc-500">
          {entry.basis} 응시
          <ChangeText current={entry.examinees} previous={entry.previousExaminees} />
        </p>
      </div>
    </li>
  );
}
