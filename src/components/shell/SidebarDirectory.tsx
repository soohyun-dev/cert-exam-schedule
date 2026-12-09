import type { Grade, Qualification } from "@/lib/data/types";
import { GRADES } from "@/lib/data/types";
import { SidebarDirectoryGroup } from "./SidebarDirectoryGroup";

/**
 * 등급별로 접었다 펴는 전체 종목 목록. 서버는 등급별 개수만 그리고, 종목 링크는 처음 펼칠 때 색인을 받아 그린다.
 * (모든 페이지에 600여 개 링크를 넣으면 페이지마다 200KB 이상 늘어 배포 용량이 커짐. 전체 링크는 메인의 등급별 목록에 있음)
 */
export function SidebarDirectory({ qualifications }: { qualifications: Qualification[] }) {
  const counts = countByGrade(qualifications);
  return (
    <section aria-labelledby="sidebar-directory">
      <h2 id="sidebar-directory" className="px-3 pb-2 text-xs font-semibold text-sub">
        전체 종목
      </h2>
      <div className="space-y-0.5">
        {GRADES.filter((grade) => counts.get(grade)).map((grade) => (
          <SidebarDirectoryGroup key={grade} grade={grade} count={counts.get(grade) ?? 0} />
        ))}
      </div>
    </section>
  );
}

function countByGrade(qualifications: Qualification[]): Map<Grade, number> {
  const counts = new Map<Grade, number>();
  for (const q of qualifications) counts.set(q.grade, (counts.get(q.grade) ?? 0) + 1);
  return counts;
}
