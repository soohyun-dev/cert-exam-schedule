import { RankingBoard } from "@/components/ranking/RankingBoard";
import { LastUpdated } from "@/components/common/LastUpdated";
import { getRanking } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";

const STATS_SOURCE_URL = "https://www.data.go.kr/data/15025329/openapi.do";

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
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          자격증 응시자 순위{ranking && <span className="text-emerald-700"> {ranking.year}</span>}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          응시자가 많은 국가기술자격 종목 순위입니다. 필기 응시자 기준이며, 필기가 없는 종목은 실기 응시자로 셉니다.
        </p>
      </header>

      {ranking ? (
        <RankingBoard entries={ranking.entries} />
      ) : (
        <p className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600">응시자 통계를 모으는 중입니다. 곧 공개됩니다.</p>
      )}

      <p className="text-xs text-zinc-500">
        출처:{" "}
        <a href={STATS_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">
          한국산업인력공단 국가기술자격 통계
        </a>
        . 연간 집계로, 한 해가 끝난 뒤 공개됩니다.
      </p>
      {ranking && <LastUpdated at={ranking.refreshedAt} />}
    </div>
  );
}
