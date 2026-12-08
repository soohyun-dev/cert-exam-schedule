import Link from "next/link";
import { GRADES, type Qualification } from "@/lib/data/types";

/** 등급별 전체 종목 링크 (모든 종목 페이지로 가는 내부 링크 → 검색엔진 수집에도 도움) */
export function GradeDirectory({ qualifications }: { qualifications: Qualification[] }) {
  return (
    <section className="space-y-3" aria-labelledby="grade-directory">
      <h2 id="grade-directory" className="text-lg font-bold">
        등급별 전체 종목
      </h2>
      <div className="space-y-2">
        {GRADES.map((grade) => {
          const items = qualifications
            .filter((q) => q.grade === grade)
            .sort((a, b) => a.name.localeCompare(b.name, "ko"));
          return (
            <details key={grade} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <summary className="cursor-pointer font-medium">
                {grade} <span className="text-sm text-zinc-500 dark:text-zinc-400">{items.length}개</span>
              </summary>
              <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
                {items.map((q) => (
                  <li key={q.slug}>
                    <Link href={`/exam/${q.slug}`} className="text-zinc-700 hover:underline dark:text-zinc-300">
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
