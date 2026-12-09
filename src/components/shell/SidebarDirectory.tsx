import Link from "next/link";
import type { Grade, Qualification } from "@/lib/data/types";
import { GRADES } from "@/lib/data/types";

/** 등급별로 접었다 펴는 전체 종목 목록. 서버에서 그려 모든 페이지에서 내부 링크로도 쓰인다 */
export function SidebarDirectory({ qualifications }: { qualifications: Qualification[] }) {
  const byGrade = groupByGrade(qualifications);
  return (
    <section aria-labelledby="sidebar-directory">
      <h2 id="sidebar-directory" className="px-3 pb-2 text-xs font-semibold text-sub">
        전체 종목
      </h2>
      <div className="space-y-0.5">
        {GRADES.map((grade) => {
          const items = byGrade.get(grade) ?? [];
          if (items.length === 0) return null;
          return (
            <details key={grade} className="group">
              <summary className="press flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-ink/80 hover:bg-canvas hover:text-ink [&::-webkit-details-marker]:hidden">
                <span>
                  {grade} <span className="num ml-0.5 text-xs font-medium text-sub">{items.length}</span>
                </span>
                <span className="text-xs text-sub transition-transform group-open:rotate-90" aria-hidden>
                  ›
                </span>
              </summary>
              <ul className="my-1 ml-3 space-y-0.5 border-l border-line pl-2">
                {items.map((q) => (
                  <li key={q.slug}>
                    <Link href={`/exam/${q.slug}`} className="block truncate rounded-lg px-2 py-1.5 text-[13px] text-ink/75 hover:bg-canvas hover:text-ink">
                      {q.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}

function groupByGrade(qualifications: Qualification[]): Map<Grade, Qualification[]> {
  const byGrade = new Map<Grade, Qualification[]>();
  for (const q of [...qualifications].sort((a, b) => a.name.localeCompare(b.name, "ko"))) {
    byGrade.set(q.grade, [...(byGrade.get(q.grade) ?? []), q]);
  }
  return byGrade;
}
