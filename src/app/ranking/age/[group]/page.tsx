import { notFound } from "next/navigation";
import Link from "@/components/common/Link";
import { PageHeader } from "@/components/ui/headers";
import { AGE_GROUPS } from "@/lib/acquisitions/acquisitions";
import { AGE_RANKING_SIZE, agePagePath, ageRanking, ageSlugOf, findAgeGroup, withSubjectParticle } from "@/lib/acquisitions/ageRanking";
import { decodeSlug, examPagePath, getAcquisitions, getQualifications } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";
import { formatCount, formatRate } from "@/lib/stats/format";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAcquisitions() ? AGE_GROUPS.map((group) => ({ group: ageSlugOf(group) })) : [];
}

async function pageOf(params: PageProps<"/ranking/age/[group]">["params"]) {
  const group = findAgeGroup(decodeSlug((await params).group));
  const snapshot = getAcquisitions();
  if (!group || !snapshot) return null;
  return { group, period: `${snapshot.fromYear}~${snapshot.toYear}년`, entries: ageRanking(snapshot.items, getQualifications(), group) };
}

export async function generateMetadata({ params }: PageProps<"/ranking/age/[group]">) {
  const page = await pageOf(params);
  if (!page) return {};
  const top = page.entries.slice(0, 3).map((entry) => entry.name);
  return pageMetadata({
    title: `${withSubjectParticle(page.group)} 많이 딴 자격증 TOP ${AGE_RANKING_SIZE} | ${page.period} 국가기술자격 취득자`,
    description: `${page.period} 국가기술자격 취득자 중 취득 당시 ${withSubjectParticle(page.group)} 많은 종목 순위. 상위: ${top.join(", ")}. 한국산업인력공단 국가자격취득자 현황 기준.`,
    path: agePagePath(page.group),
  });
}

export default async function AgeRankingPage({ params }: PageProps<"/ranking/age/[group]">) {
  const page = await pageOf(params);
  if (!page) notFound();
  const { group, period, entries } = page;
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-6">
      <PageHeader
        back={{ href: "/ranking", label: "자격증 응시자 순위" }}
        eyebrow="연령대별 취득자"
        title={`${withSubjectParticle(group)} 많이 딴 자격증 TOP ${AGE_RANKING_SIZE}`}
        description={`${period}에 국가기술자격을 딴 사람을 취득 당시 나이로 나눠, ${group} 취득자가 많은 종목 순으로 모았어요.`}
      />
      <nav aria-label="다른 연령대" className="flex flex-wrap gap-2">
        {AGE_GROUPS.map((other) => (
          <Link
            key={other}
            href={agePagePath(other)}
            aria-current={other === group ? "page" : undefined}
            className={`press rounded-full px-3.5 py-1.5 text-sm font-semibold ${other === group ? "bg-brand text-white" : "bg-white text-sub hover:text-ink"}`}
          >
            {other}
          </Link>
        ))}
      </nav>
      <ol className="divide-y divide-line rounded-card bg-white">
        {entries.map((entry, index) => (
          <li key={entry.slug}>
            <Link href={examPagePath(entry.slug)} className="press flex items-center gap-4 px-5 py-3.5 hover:bg-canvas">
              <span className="num w-6 shrink-0 text-right font-bold text-brand-strong">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{entry.name}</span>
                <span className="text-xs text-sub">{entry.grade}</span>
              </span>
              <span className="num shrink-0 text-right text-sm">
                {formatCount(entry.count)}
                <span className="block text-xs text-sub">종목 취득자의 {formatRate(entry.share)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="text-xs leading-relaxed text-sub">
        한국산업인력공단 국가기술자격 연령별 취득현황 기준({period} 합계). 응시자 순위와 달리 자격을 딴 사람 수이고, 과정평가형 등 시험 밖 취득도 들어 있어요.
      </p>
    </div>
  );
}
