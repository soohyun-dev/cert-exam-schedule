import Link from "@/components/common/Link";
import { PeriodText } from "@/components/common/DateText";
import type { Period } from "@/lib/data/types";
import type { RoundGroup } from "@/lib/schedule/roundGroups";
import { roundTitleOf } from "@/lib/schedule/roundName";
import { MoreQualifications } from "./MoreQualifications";

/**
 * 카드 강조 단계. 색만으로 구분하지 않도록 문구(highlight)도 함께 바뀐다.
 * live: 지금 진행 중 / urgent: 마감 임박 / soon: 곧 시작 / done: 끝남(흐리게)
 */
export type CardTone = "live" | "urgent" | "soon" | "done";

const BADGE: Record<CardTone, string> = {
  live: "bg-brand text-white",
  urgent: "bg-bad text-white",
  soon: "bg-info-soft text-info",
  done: "bg-canvas text-sub",
};

interface RoundGroupCardProps {
  group: RoundGroup;
  kind: string;
  period: Period;
  /** 오른쪽 강조 문구 (예: "마감 D-3") */
  highlight: string;
  tone: CardTone;
}

/** 같은 일정을 쓰는 종목 묶음 한 건 */
export function RoundGroupCard({
  group,
  kind,
  period,
  highlight,
  tone,
}: RoundGroupCardProps) {
  const others = group.qualificationCount - group.examples.length;
  const isDone = tone === "done";
  return (
    <li
      className={`flex flex-col rounded-card bg-white p-5 ${isDone ? "opacity-70" : ""}`}
      data-testid="round-group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-md bg-canvas px-1.5 py-0.5 font-semibold text-ink">
              {group.grades.join("·")}
            </span>
            <span className="num text-sub">
              {roundTitleOf(group.round.year, group.round.round)}
            </span>
          </p>
          <p className="mt-2 text-[17px] leading-snug font-bold">{kind}</p>
          <p className="num mt-0.5 text-[15px] font-medium text-ink/80">
            <PeriodText period={period} />
          </p>
        </div>
        <span
          className={`num shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${BADGE[tone]}`}
        >
          {highlight}
        </span>
      </div>
      <p className="sr-only">{group.title}</p>
      <ul className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-4 text-xs">
        {group.examples.map((example) => (
          <li key={example.slug}>
            <Link
              href={`/exam/${example.slug}`}
              className="press inline-block rounded-full bg-canvas px-2.5 py-1 font-medium hover:bg-line"
            >
              {example.name}
            </Link>
          </li>
        ))}
        {others > 0 && <MoreQualifications groupKey={group.key} shownCount={group.examples.length} otherCount={others} />}
      </ul>
    </li>
  );
}
