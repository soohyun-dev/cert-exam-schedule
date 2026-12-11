import Link from "@/components/common/Link";
import { examPagePath } from "@/lib/data/repository";
import { formatCount, formatRate } from "@/lib/stats/format";
import type { RankingEntry } from "@/lib/stats/ranking";
import type { RankingTopic } from "@/lib/stats/topics";

const MEDAL_RANKS = 3;

/** 순위 주제 페이지의 목록. 강조 값은 주제에 따라 합격률 또는 응시자 수 */
export function TopicRankList({ entries, topic, showGrade = true }: { entries: RankingEntry[]; topic: RankingTopic; showGrade?: boolean }) {
  return (
    <ol className="divide-y divide-line rounded-card bg-white px-5">
      {entries.map((entry, index) => (
        <li key={entry.jmCd} className="flex items-center gap-4 py-3.5">
          <span
            className={`num flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
              index < MEDAL_RANKS ? "bg-brand text-white" : "bg-canvas text-sub"
            }`}
          >
            {index + 1}
          </span>
          <span className="min-w-0 flex-1">
            <Link href={examPagePath(entry.slug)} className="block truncate font-semibold hover:underline">
              {entry.name}
            </Link>
            <span className="text-xs text-sub">
              {showGrade && `${entry.grade} · `}
              {topic.metric === "passRate" ? `응시 ${formatCount(entry.examinees)}` : `최종 합격률 ${formatRate(entry.practicalPassRate)}`}
            </span>
          </span>
          <span className="num shrink-0 text-right text-lg font-extrabold">
            {topic.metric === "passRate" ? formatRate(entry.practicalPassRate) : formatCount(entry.examinees)}
          </span>
        </li>
      ))}
    </ol>
  );
}
