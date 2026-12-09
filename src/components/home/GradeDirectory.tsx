import Link from "next/link";
import { SectionHeader } from "@/components/ui/headers";
import { GRADES, type Qualification } from "@/lib/data/types";

/** 등급별 전체 종목 링크 (모든 종목 페이지로 가는 내부 링크 → 검색엔진 수집에도 도움) */
export function GradeDirectory({
  qualifications,
}: {
  qualifications: Qualification[];
}) {
  return (
    <section className="space-y-4" aria-labelledby="grade-directory">
      <SectionHeader
        id="grade-directory"
        title="등급별 전체 종목"
        description="눌러서 펼치면 모든 종목을 볼 수 있습니다."
      />
      <div className="grid items-start gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {GRADES.map((grade) => {
          const items = qualifications
            .filter((q) => q.grade === grade)
            .sort((a, b) => a.name.localeCompare(b.name, "ko"));
          return (
            <details key={grade} className="group rounded-card bg-white p-5">
              <summary className="flex items-center justify-between font-semibold">
                <span>
                  {grade}{" "}
                  <span className="ml-1 text-sm font-medium text-sub">
                    {items.length}개
                  </span>
                </span>
                <span
                  className="text-sub transition-transform group-open:rotate-180"
                  aria-hidden
                >
                  ⌄
                </span>
              </summary>
              <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
                {items.map((q) => (
                  <li key={q.slug}>
                    <Link
                      href={`/exam/${q.slug}`}
                      className="text-ink hover:underline"
                    >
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
