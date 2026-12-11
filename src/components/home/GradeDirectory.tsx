import Link from "@/components/common/Link";
import { SectionHeader } from "@/components/ui/headers";
import { gradeAnchorOf } from "@/lib/data/gradeAnchor";
import { GRADES, type Grade, type Qualification } from "@/lib/data/types";

/** 등급별 종목 수와 전체 종목 페이지 바로가기 (전 종목 링크는 /exams에: 홈 무게를 줄이려고 옮김) */
export function GradeDirectory({ qualifications }: { qualifications: Qualification[] }) {
  const counts = new Map<Grade, number>();
  for (const q of qualifications) counts.set(q.grade, (counts.get(q.grade) ?? 0) + 1);

  return (
    <section className="space-y-4" aria-labelledby="grade-directory">
      <SectionHeader id="grade-directory" title="등급별 전체 종목" description={`${qualifications.length}개 종목을 등급별로 볼 수 있어요.`} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {GRADES.filter((grade) => counts.get(grade)).map((grade) => (
          <li key={grade}>
            <Link href={`/exams#${gradeAnchorOf(grade)}`} className="press block h-full rounded-card bg-white p-4 hover:ring-2 hover:ring-brand/30">
              <p className="font-bold">{grade}</p>
              <p className="num mt-1 text-sm text-sub">{counts.get(grade)}개 종목</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
