import type { Metadata } from "next";
import Link from "@/components/common/Link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { TopicRankList } from "@/components/ranking/TopicRankList";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import { examPagePath, getRanking } from "@/lib/data/repository";
import { MIN_EXAMINEES_FOR_PASS_RATE } from "@/lib/stats/ranking";
import { findTopic, RANKING_TOPICS, TOPIC_TOP_COUNT, topicSections } from "@/lib/stats/topics";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo/jsonLd";
import { SITE } from "@/lib/site";

// 주제 3개를 빌드 때 모두 만든다. 다른 주소는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return RANKING_TOPICS.map((topic) => ({ topic: topic.slug }));
}

async function findTopicFrom(params: PageProps<"/ranking/[topic]">["params"]) {
  const { topic } = await params;
  return findTopic(topic);
}

export async function generateMetadata({ params }: PageProps<"/ranking/[topic]">): Promise<Metadata> {
  const topic = await findTopicFrom(params);
  const ranking = getRanking();
  if (!topic || !ranking) return {};
  const top = topicSections(ranking.entries, topic).overall.slice(0, 3).map((e) => e.name);
  return pageMetadata({
    title: `${topic.title} ${ranking.year} | ${topic.searchPhrase} TOP ${TOPIC_TOP_COUNT}`,
    description: `${ranking.year}년 국가기술자격 ${topic.shortTitle} TOP ${TOPIC_TOP_COUNT}와 등급별 순위. 상위: ${top.join(", ")}. 한국산업인력공단 공식 통계 기준.`,
    path: `/ranking/${topic.slug}`,
  });
}

export default async function RankingTopicPage({ params }: PageProps<"/ranking/[topic]">) {
  const topic = await findTopicFrom(params);
  if (!topic) notFound();
  const ranking = getRanking();
  if (!ranking) notFound();

  const sections = topicSections(ranking.entries, topic);
  const pagePath = `/ranking/${topic.slug}`;
  const isPassRate = topic.metric === "passRate";

  return (
    <div className="animate-rise space-y-10">
      <JsonLd
        data={[
          itemListJsonLd(
            `${topic.title} ${ranking.year}`,
            sections.overall.map((e) => ({ name: e.name, url: `${SITE.url}${examPagePath(e.slug)}` })),
          ),
          breadcrumbJsonLd([
            { name: SITE.name, url: SITE.url },
            { name: "응시자 순위", url: `${SITE.url}/ranking` },
            { name: topic.title, url: `${SITE.url}${pagePath}` },
          ]),
        ]}
      />
      <div className="space-y-3">
        <nav aria-label="breadcrumb" className="text-[13px] text-sub">
          <Link href="/ranking" className="hover:text-ink hover:underline">
            응시자 순위
          </Link>
          <span className="mx-1.5" aria-hidden>
            ›
          </span>
          <span>{topic.shortTitle}</span>
        </nav>
        <PageHeader
          title={
            <>
              {topic.title} <span className="text-brand-strong">{ranking.year}</span>
            </>
          }
          description={topic.description}
        />
        <TopicLinks currentSlug={topic.slug} />
      </div>

      <section className="space-y-4" aria-labelledby="overall-heading">
        <SectionHeader id="overall-heading" title={`전체 TOP ${TOPIC_TOP_COUNT}`} />
        <TopicRankList entries={sections.overall} topic={topic} />
      </section>

      <section className="space-y-4" aria-labelledby="by-grade-heading">
        <SectionHeader id="by-grade-heading" title="등급별 순위" />
        <div className="grid gap-6 lg:grid-cols-2">
          {sections.byGrade.map(({ grade, entries }) => (
            <div key={grade} className="space-y-2">
              <h3 className="font-bold">{grade}</h3>
              <TopicRankList entries={entries} topic={topic} showGrade={false} />
            </div>
          ))}
        </div>
      </section>

      <div className="space-y-2 rounded-card bg-white p-5 text-sm text-sub">
        <p>
          <strong className="text-ink">기준</strong>: 한국산업인력공단 국가기술자격 통계 {ranking.year}년 집계.
          {isPassRate
            ? ` 합격률은 최종(실기) 합격자 ÷ 실기 응시자이며, 응시자가 ${MIN_EXAMINEES_FOR_PASS_RATE}명 미만인 종목은 합격률이 크게 튀어 뺐습니다.`
            : " 응시자는 필기 기준(필기가 없으면 실기)입니다."}
        </p>
        {isPassRate && <p>합격률은 응시자 수준·준비 기간에 따라 달라 실제 체감 난이도와 다를 수 있습니다. 참고용으로 보세요.</p>}
        <p>
          모든 종목은{" "}
          <Link href="/ranking" className="font-semibold text-brand-strong hover:underline">
            전체 순위표
          </Link>
          에서 등급별로 정렬해 볼 수 있습니다.
        </p>
      </div>
      <LastUpdated at={ranking.refreshedAt} />
    </div>
  );
}

/** 다른 순위 주제로 가는 칩 */
function TopicLinks({ currentSlug }: { currentSlug: string }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {RANKING_TOPICS.map((topic) => {
        const isCurrent = topic.slug === currentSlug;
        return (
          <li key={topic.slug}>
            <Link
              href={`/ranking/${topic.slug}`}
              aria-current={isCurrent ? "page" : undefined}
              className={`press inline-block rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                isCurrent ? "bg-ink text-white" : "bg-white text-sub shadow-[0_0_0_1px_var(--color-line)] hover:text-ink"
              }`}
            >
              {topic.shortTitle}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
