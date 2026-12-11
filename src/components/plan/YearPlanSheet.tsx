"use client";

import { useState } from "react";
import Link from "@/components/common/Link";
import { PageHeader } from "@/components/ui/headers";
import { defaultPlanYear, planRowsOf, planYearsOf, type PlanRow } from "@/lib/favorites/yearPlan";
import { useFavoriteSchedules, type FavoriteScheduleLookup, type FavoriteSchedules } from "@/lib/favorites/useFavoriteSchedules";
import { useFavorites } from "@/lib/favorites/useFavorites";
import type { FavoriteItem } from "@/lib/favorites/favorites";
import type { IsoDate, Period } from "@/lib/data/types";
import { formatShortDate, formatShortPeriod } from "@/lib/schedule/date";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";

const BUTTON = "press rounded-full px-4 py-2 text-sm font-bold";

/** 내 종목의 한 해 일정을 A4 한 장 모양으로. 인쇄·PDF는 브라우저 인쇄 기능을 쓴다 */
export function YearPlanSheet() {
  const today = useSeoulToday();
  const { favorites, isReady } = useFavorites();
  const schedules = useFavoriteSchedules(favorites.length > 0);

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader title="내 연간 응시 계획표" description="즐겨찾기한 종목의 한 해 일정을 한 장으로 모았어요. 인쇄하거나 PDF로 저장하세요." />
      </div>
      <SheetBody favorites={favorites} isReady={isReady} schedules={schedules} today={today} />
    </div>
  );
}

interface SheetBodyProps {
  favorites: FavoriteItem[];
  isReady: boolean;
  schedules: FavoriteSchedules;
  today: IsoDate | null;
}

function SheetBody({ favorites, isReady, schedules, today }: SheetBodyProps) {
  if (!isReady || !today) return <div className="skeleton h-64 rounded-card" aria-hidden />;
  if (favorites.length === 0) {
    return (
      <p className="rounded-card bg-white p-5 text-sm text-sub">
        아직 즐겨찾기한 종목이 없어요. 종목 페이지에서 <strong className="text-ink">☆ 즐겨찾기</strong>를 누른 뒤 다시 와 주세요.{" "}
        <Link href="/" className="font-semibold text-brand-strong hover:underline">
          홈으로
        </Link>
      </p>
    );
  }
  if (schedules.state === "loading") return <div className="skeleton h-64 rounded-card" aria-hidden />;
  if (schedules.state === "error") return <p className="rounded-card bg-white p-5 text-sm text-bad">일정을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>;
  return <Sheet favorites={favorites} lookup={schedules} today={today} />;
}

function Sheet({ favorites, lookup, today }: { favorites: FavoriteItem[]; lookup: FavoriteScheduleLookup; today: IsoDate }) {
  const roundLists = favorites.map((favorite) => lookup.roundsOf(favorite.slug));
  const years = planYearsOf(roundLists);
  const [picked, setPicked] = useState<number | null>(null);
  const year = picked ?? defaultPlanYear(roundLists, today);
  if (year === null) return <p className="rounded-card bg-white p-5 text-sm text-sub">즐겨찾기한 종목의 공고된 일정이 아직 없어요.</p>;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {years.map((candidate) => (
          <button
            key={candidate}
            type="button"
            aria-pressed={candidate === year}
            onClick={() => setPicked(candidate)}
            className={`${BUTTON} ${candidate === year ? "bg-ink text-white" : "bg-white text-ink shadow-[0_0_0_1px_var(--color-line)]"}`}
          >
            {candidate}년
          </button>
        ))}
        <button type="button" onClick={() => window.print()} className={`${BUTTON} ml-auto bg-brand text-white hover:bg-brand-strong`}>
          인쇄 · PDF 저장
        </button>
      </div>

      <article className="space-y-6 rounded-card bg-white p-6 print:rounded-none print:p-0">
        <header className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
          <h2 className="text-xl font-bold">{year}년 내 응시 계획표</h2>
          <p className="num text-xs text-sub">{formatShortDate(today)} 기준 · 큐넷 공고 기준 참고용 · 시험모아</p>
        </header>
        {favorites.map((favorite) => (
          <PlanTable key={favorite.slug} name={favorite.name} rows={planRowsOf(lookup.roundsOf(favorite.slug), year)} year={year} />
        ))}
      </article>
    </>
  );
}

const periodText = (period: Period | null) => (period ? formatShortPeriod(period) : "-");

function PlanTable({ name, rows, year }: { name: string; rows: PlanRow[]; year: number }) {
  return (
    <section className="break-inside-avoid space-y-2">
      <h3 className="font-bold">{name}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-sub">{year}년 일정이 아직 공고되지 않았어요.</p>
      ) : (
        <table className="num w-full text-left text-sm">
          <thead className="text-xs text-sub">
            <tr className="border-b border-line">
              <th className="py-1.5 pr-2 font-medium">회차</th>
              <th className="py-1.5 pr-2 font-medium">원서접수</th>
              <th className="py-1.5 pr-2 font-medium">시험</th>
              <th className="py-1.5 font-medium">발표</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.roundName}-${row.stage}`} className="border-b border-line/60">
                <td className="py-1.5 pr-2 whitespace-nowrap">
                  {row.roundName} {row.stage}
                </td>
                <td className="py-1.5 pr-2">
                  {periodText(row.registration)}
                  {row.hasExtraRegistration && <span className="ml-1 text-xs text-sub">(추가 있음)</span>}
                </td>
                <td className="py-1.5 pr-2">{periodText(row.exam)}</td>
                <td className="py-1.5">{row.pass ? formatShortDate(row.pass) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
