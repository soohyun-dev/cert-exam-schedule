import Link from "@/components/common/Link";
import { PageHeader } from "@/components/ui/headers";
import { reportPagePath } from "@/lib/stats/report";
import { agePagePath } from "@/lib/acquisitions/ageRanking";
import { RankingBoard } from "@/components/ranking/RankingBoard";
import { LastUpdated } from "@/components/common/LastUpdated";
import { getAcquisitions, getRanking } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";
import { RANKING_TOPICS, TOPIC_TOP_COUNT } from "@/lib/stats/topics";

export function generateMetadata() {
  const ranking = getRanking();
  const yearLabel = ranking ? `${ranking.year} ` : "";
  return pageMetadata({
    title: `자격증 응시자 순위 ${yearLabel}| 응시자 많은 국가기술자격·합격률`,
    description: `${yearLabel}국가기술자격 종목별 응시자 수 순위와 필기·최종 합격률. 기능사·산업기사·기사·기술사 등급별로 비교하세요.`,
    path: "/ranking",
  });
}

export default function RankingPage() {
  const ranking = getRanking();
  const acquisitions = getAcquisitions();
  return (
    <div className="animate-rise space-y-6">
      <PageHeader
        title={
          <>
            자격증 응시자 순위
            {ranking && (
              <span className="text-brand-strong"> {ranking.year}</span>
            )}
          </>
        }
        description="응시자가 많은 국가기술자격 종목 순위입니다. 필기 응시자 기준이며, 필기가 없는 종목은 실기 응시자로 셉니다."
      />

      {ranking && (
        <nav aria-label="순위 주제" className="flex flex-wrap gap-2">
          {RANKING_TOPICS.map((topic) => (
            <Link
              key={topic.slug}
              href={`/ranking/${topic.slug}`}
              className="press inline-block rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-sub shadow-[0_0_0_1px_var(--color-line)] hover:text-ink"
            >
              {topic.shortTitle} TOP {TOPIC_TOP_COUNT} →
            </Link>
          ))}
          {acquisitions && (
            <Link href={agePagePath("20대")} className="press inline-block rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-sub shadow-[0_0_0_1px_var(--color-line)] hover:text-ink">
              연령대별 많이 딴 자격증 →
            </Link>
          )}
          <Link href={reportPagePath(ranking.year)} className="press inline-block rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-semibold text-brand-strong hover:bg-brand-soft/70">
            {ranking.year} 통계 리포트 →
          </Link>
        </nav>
      )}

      {ranking ? (
        <RankingBoard entries={ranking.entries} />
      ) : (
        <p className="rounded-card bg-white p-5 text-sm text-sub">
          응시자 통계를 모으는 중입니다. 곧 공개됩니다.
        </p>
      )}

      <p className="text-xs text-sub">
        출처: 한국산업인력공단 국가기술자격 통계(공공데이터포털). 연간 집계로, 한 해가 끝난 뒤 공개됩니다.
      </p>
      {ranking && <LastUpdated at={ranking.refreshedAt} />}
    </div>
  );
}
