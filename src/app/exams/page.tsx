import Link from "@/components/common/Link";
import { PageHeader } from "@/components/ui/headers";
import { getQualifications } from "@/lib/data/repository";
import { GRADES } from "@/lib/data/types";
import { gradeAnchorOf } from "@/lib/data/gradeAnchor";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "전체 자격증 종목 | 기술사·기사·기능사·국가전문자격 시험일정",
  description: "국가기술자격(기술사·기능장·기사·산업기사·기능사)과 국가전문자격 전 종목을 등급별로 모았습니다. 종목을 눌러 시험일정을 확인하세요.",
  path: "/exams",
});

/**
 * 전 종목 링크 페이지. 홈에 600여 개 링크를 두면 홈이 무거워져 여기로 옮겼다
 * (검색엔진이 모든 종목 페이지를 찾아가는 내부 링크 경로: 홈·사이드바 → 여기 → 종목).
 */
export default function ExamsPage() {
  const qualifications = getQualifications();
  return (
    <div className="animate-rise space-y-8">
      <PageHeader title="전체 자격증 종목" description={`국가기술자격과 국가전문자격 ${qualifications.length}개 종목을 등급별로 모았습니다.`} />
      <nav aria-label="등급 바로가기" className="flex flex-wrap gap-2">
        {GRADES.map((grade) => (
          <a key={grade} href={`#${gradeAnchorOf(grade)}`} className="press rounded-full bg-white px-4 py-2 text-sm font-semibold hover:bg-line">
            {grade}
          </a>
        ))}
        <Link href="/field" className="press rounded-full bg-brand-soft px-4 py-2 text-sm font-semibold text-brand-strong hover:bg-line">
          분야별로 보기 →
        </Link>
      </nav>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {GRADES.map((grade) => {
          const items = qualifications.filter((q) => q.grade === grade).sort((a, b) => a.name.localeCompare(b.name, "ko"));
          return (
            <section key={grade} id={gradeAnchorOf(grade)} className="scroll-mt-20 rounded-card bg-white p-5" aria-labelledby={`${gradeAnchorOf(grade)}-heading`}>
              <h2 id={`${gradeAnchorOf(grade)}-heading`} className="font-bold">
                {grade} <span className="ml-1 text-sm font-medium text-sub">{items.length}개</span>
              </h2>
              {/* 600여 개라 링크마다 클래스·Link 컴포넌트를 붙이지 않고 부모에서 스타일을 준다 (HTML·RSC 무게) */}
              <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm [&_a:hover]:underline">
                {items.map((q) => (
                  <li key={q.slug}>
                    <a href={`/exam/${q.slug}`}>{q.name}</a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
