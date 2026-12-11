"use client";

import { PassRateBandPill } from "@/components/common/PassRateBandPill";
import Link from "@/components/common/Link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import {
  compareSummary,
  MAX_COMPARE,
  parseCompareItems,
  type CompareSummary,
} from "@/lib/compare/compare";
import type { CompareStat, CompareStatsIndex } from "@/lib/data/repository";
import type { IsoDate } from "@/lib/data/types";
import { useFavorites } from "@/lib/favorites/useFavorites";
import {
  useFavoriteSchedules,
  type FavoriteScheduleLookup,
} from "@/lib/favorites/useFavoriteSchedules";
import { useStaticJson } from "@/lib/http/useStaticJson";
import { formatDday, formatShortDate } from "@/lib/schedule/date";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import type { SearchItem } from "@/lib/search/searchQualifications";
import { formatCount, formatRate } from "@/lib/stats/format";

const STATS_PATH = "/api/compare-stats";
const PRESETS: { label: string; slugs: string[] }[] = [
  {
    label: "전기 기사·산업기사·기능사",
    slugs: ["전기기사", "전기산업기사", "전기기능사"],
  },
  {
    label: "정보처리 기사·산업기사",
    slugs: ["정보처리기사", "정보처리산업기사"],
  },
  {
    label: "산업안전 기사·산업기사",
    slugs: ["산업안전기사", "산업안전산업기사"],
  },
];

const compareHref = (pathname: string, slugs: string[]) =>
  slugs.length
    ? `${pathname}?items=${slugs.map(encodeURIComponent).join(",")}`
    : pathname;

/** 종목 2~3개를 나란히 비교. 고른 종목은 주소(?items=)에 남아 공유할 수 있다 */
export function CompareBoard({ searchItems }: { searchItems: SearchItem[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const bySlug = new Map(searchItems.map((item) => [item.slug, item]));
  const slugs = parseCompareItems(useSearchParams().get("items"), (slug) =>
    bySlug.has(slug),
  );
  const { favorites } = useFavorites();
  const today = useSeoulToday();
  const schedules = useFavoriteSchedules(slugs.length > 0);
  const stats = useStaticJson<CompareStatsIndex>(STATS_PATH, slugs.length > 0);

  // 주소 갱신(router.replace)은 바로 반영되지 않는다. 그 사이 또 추가하면 예전 목록에 덧붙여
  // 앞서 고른 종목이 빠지므로, 마지막으로 요청한 목록을 기준으로 삼고 주소가 바뀌면 맞춘다.
  const requestedSlugs = useRef(slugs);
  const slugsKey = slugs.join(",");
  useEffect(() => {
    requestedSlugs.current = slugsKey ? slugsKey.split(",") : [];
  }, [slugsKey]);

  const setSlugs = (next: string[]) => {
    requestedSlugs.current = next.slice(0, MAX_COMPARE);
    router.replace(compareHref(pathname, requestedSlugs.current), { scroll: false });
  };
  const add = (item: SearchItem) => {
    const current = requestedSlugs.current;
    if (!current.includes(item.slug)) setSlugs([...current, item.slug]);
  };
  const remove = (slug: string) => setSlugs(requestedSlugs.current.filter((s) => s !== slug));
  const isFull = slugs.length >= MAX_COMPARE;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="lg:w-96">
          {isFull ? (
            <p className="rounded-2xl bg-white px-4 py-3 text-sm text-sub">
              최대 {MAX_COMPARE}개까지 비교할 수 있어요. 빼고 다시 추가하세요.
            </p>
          ) : (
            <QualificationSearch
              items={searchItems}
              variant="compare"
              onSelect={add}
            />
          )}
        </div>
        {favorites.length > 0 && (
          <button
            type="button"
            onClick={() =>
              setSlugs(
                favorites.map((f) => f.slug).filter((slug) => bySlug.has(slug)),
              )
            }
            className="self-start rounded-full bg-white px-4 py-2.5 text-sm font-bold text-brand-strong shadow-[0_0_0_1px_var(--color-line)] hover:bg-brand-soft lg:self-auto"
          >
            ★ 내 종목으로 채우기
          </button>
        )}
      </div>

      {slugs.length === 0 ? (
        <EmptyState />
      ) : (
        <CompareTable
          items={slugs.map((slug) => bySlug.get(slug)!)}
          today={today}
          lookup={schedules.state === "ready" ? schedules : null}
          stats={stats.state === "ready" ? stats.data : null}
          onRemove={remove}
        />
      )}
    </div>
  );
}

function EmptyState() {
  const pathname = usePathname();
  return (
    <div className="rounded-card bg-white p-6">
      <p className="text-[15px] font-bold">어떤 종목을 고민 중인가요?</p>
      <p className="mt-1 text-sm text-sub">
        종목을 검색해 추가하면 다음 일정, 접수 기간, 응시자 수, 합격률을 나란히
        보여드려요.
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <li key={preset.label}>
            <Link
              href={compareHref(pathname, preset.slugs)}
              replace
              scroll={false}
              className="press inline-block rounded-full bg-canvas px-3.5 py-2 text-sm font-semibold hover:bg-line"
            >
              {preset.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface CompareTableProps {
  items: SearchItem[];
  today: IsoDate | null;
  lookup: FavoriteScheduleLookup | null;
  stats: CompareStatsIndex | null;
  onRemove: (slug: string) => void;
}

interface CompareRow {
  label: string;
  render: (
    item: SearchItem,
    summary: CompareSummary | null,
    stat: CompareStat | null,
  ) => ReactNode;
}

const Pending = () => (
  <span className="skeleton inline-block h-5 w-20 rounded" aria-hidden />
);
const None = ({ text = "-" }: { text?: string }) => (
  <span className="text-sub">{text}</span>
);

function rowsFor(
  statsYear: number | null,
  bestRates: { written: number | null; practical: number | null },
): CompareRow[] {
  const rate = (value: number | null | undefined, best: number | null) =>
    value === null || value === undefined ? (
      <None />
    ) : (
      <span className={value === best ? "font-bold text-brand-strong" : ""}>
        {formatRate(value)}
      </span>
    );
  return [
    { label: "등급", render: (item) => item.grade },
    {
      label: "다음 일정",
      render: (_, summary) => {
        if (!summary) return <Pending />;
        if (!summary.nextEvent) return <None text="남은 일정 없음" />;
        return (
          <>
            <span className="num block text-[22px] leading-none font-bold text-brand-strong">
              {formatDday(summary.nextEvent.days)}
            </span>
            <span className="mt-1.5 block font-semibold">
              {summary.nextEvent.label}
            </span>
            <span className="num block text-[13px] text-sub">
              {formatShortDate(summary.nextEvent.date)}
            </span>
          </>
        );
      },
    },
    {
      label: "다음 원서접수",
      render: (_, summary) => {
        if (!summary) return <Pending />;
        const reg = summary.nextRegistration;
        if (!reg) return <None text="예정 없음" />;
        return (
          <>
            <span className="block font-semibold">{reg.kind}</span>
            <span className="num block text-[13px] text-sub">
              {formatShortDate(reg.period.start)} ~{" "}
              {formatShortDate(reg.period.end)}
            </span>
            <span
              className={`num mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${reg.isOpen ? "bg-brand text-white" : "bg-info-soft text-info"}`}
            >
              {reg.isOpen
                ? reg.days === 0
                  ? "오늘 마감"
                  : `접수 중 · 마감 ${formatDday(reg.days)}`
                : `${formatDday(reg.days)} 시작`}
            </span>
          </>
        );
      },
    },
    {
      label: "남은 회차",
      render: (_, summary) =>
        summary ? `${summary.remainingRounds}회` : <Pending />,
    },
    {
      label: statsYear ? `${statsYear}년 응시자` : "응시자",
      render: (_, __, stat) =>
        stat ? (
          <>
            <span className="num font-semibold">
              {formatCount(stat.examinees)}
            </span>
            <span className="block text-xs text-sub">{stat.basis} 기준</span>
          </>
        ) : (
          <None />
        ),
    },
    {
      label: "필기 합격률",
      render: (_, __, stat) => rate(stat?.writtenRate, bestRates.written),
    },
    {
      label: "최종 합격률",
      render: (_, __, stat) => (
        <>
          {rate(stat?.practicalRate, bestRates.practical)}
          {stat?.passRateBand && (
            <span className="mt-1 block">
              <PassRateBandPill band={stat.passRateBand} note="최종 합격률 기준, 합격률 순위 대상 종목을 3등분" />
            </span>
          )}
        </>
      ),
    },
    {
      label: "응시자 순위",
      render: (_, __, stat) =>
        stat ? <span className="num">전체 {stat.rank}위</span> : <None />,
    },
  ];
}

/** 2개 이상 비교할 때만 가장 높은 합격률을 강조 */
function bestOf(values: (number | null | undefined)[]): number | null {
  const present = values.filter((v): v is number => typeof v === "number");
  return present.length >= 2 ? Math.max(...present) : null;
}

function CompareTable({
  items,
  today,
  lookup,
  stats,
  onRemove,
}: CompareTableProps) {
  const summaries = items.map((item) =>
    today && lookup ? compareSummary(lookup.roundsOf(item.slug), today) : null,
  );
  const itemStats = items.map((item) =>
    stats ? (stats.bySlug[item.slug] ?? null) : null,
  );
  const rows = rowsFor(stats?.year ?? null, {
    written: bestOf(itemStats.map((s) => s?.writtenRate)),
    practical: bestOf(itemStats.map((s) => s?.practicalRate)),
  });

  return (
    <div className="overflow-x-auto rounded-card bg-white">
      <table
        className="w-full min-w-[36rem] table-fixed text-sm"
        data-testid="compare-table"
      >
        <colgroup>
          <col className="w-28 sm:w-36" />
          {items.map((item) => (
            <col key={item.slug} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-line">
            <th
              scope="col"
              className="sticky left-0 bg-white p-4 text-left text-xs font-medium text-sub"
            >
              <span className="sr-only">항목</span>
            </th>
            {items.map((item) => (
              <th
                key={item.slug}
                scope="col"
                className="p-4 text-left align-top"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/exam/${item.slug}`}
                    className="text-[16px] leading-snug font-bold hover:text-brand-strong"
                  >
                    {item.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemove(item.slug)}
                    aria-label={`${item.name} 비교에서 빼기`}
                    className="-m-1 shrink-0 rounded-full p-1 text-sub hover:bg-canvas hover:text-ink"
                  >
                    ✕
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.label}>
              <th
                scope="row"
                className="sticky left-0 bg-white p-4 text-left align-top text-[13px] font-medium text-sub"
              >
                {row.label}
              </th>
              {items.map((item, i) => (
                <td key={item.slug} className="p-4 align-top">
                  {row.render(item, summaries[i], itemStats[i])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
