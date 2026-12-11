import { notFound } from "next/navigation";
import Link from "@/components/common/Link";
import { PassRateBandPill } from "@/components/common/PassRateBandPill";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import { decodeSlug, examPagePath } from "@/lib/data/repository";
import { getFieldPage, getFields } from "@/lib/field/entries";
import { byExaminees, fieldPagePath, ladderOf } from "@/lib/field/fields";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { pageMetadata } from "@/lib/seo/metadata";
import { formatCount } from "@/lib/stats/format";
import { FieldSummaryCard } from "@/components/field/FieldSummaryCard";

export const dynamicParams = false;

export function generateStaticParams() {
  return getFields().map((field) => ({ field: field.slug }));
}

async function pageOf(params: PageProps<"/field/[field]">["params"]) {
  const now = new Date();
  return getFieldPage(decodeSlug((await params).field), seoulYear(now), toSeoulDate(now));
}

export async function generateMetadata({ params }: PageProps<"/field/[field]">) {
  const page = await pageOf(params);
  if (!page) return {};
  const top = [...page.entries].sort(byExaminees).slice(0, 3).map((entry) => entry.name);
  return pageMetadata({
    title: `${page.field.label} 자격증 종류 ${page.field.count}개 | 기능사부터 기술사까지 시험일정`,
    description: `${page.field.label} 분야 국가기술자격 ${page.field.count}개를 기능사·산업기사·기사·기능장·기술사 순으로 모았습니다. 응시자가 많은 종목: ${top.join(", ")}. 응시자 수·합격률 구간·다음 접수 일정 포함.`,
    path: fieldPagePath(page.field.slug),
  });
}

export default async function FieldPage({ params }: PageProps<"/field/[field]">) {
  const page = await pageOf(params);
  if (!page) notFound();
  const { field, entries, statsYear, summary } = page;
  const ladder = ladderOf(entries, byExaminees);
  return (
    <div className="animate-rise space-y-10">
      <PageHeader
        back={{ href: "/field", label: "분야별 자격증" }}
        title={`${field.label} 자격증 ${field.count}개`}
        description={`기능사부터 기술사까지 등급 순으로 모았어요. 등급 안은 ${statsYear ? `${statsYear}년 ` : ""}응시자가 많은 순이에요.`}
      />
      {summary && <FieldSummaryCard label={field.label} summary={summary} />}
      <nav aria-label="등급 바로가기" className="flex flex-wrap gap-2">
        {ladder.map((step) => (
          <a key={step.grade} href={`#${step.grade}`} className="press rounded-full bg-white px-4 py-2 text-sm font-semibold hover:bg-line">
            {step.grade} {step.items.length}
          </a>
        ))}
      </nav>
      {ladder.map((step) => (
        <section key={step.grade} id={step.grade} className="scroll-mt-20 space-y-4" aria-labelledby={`grade-${step.grade}`}>
          <SectionHeader id={`grade-${step.grade}`} title={`${field.label} ${step.grade}`} />
          <ul className="divide-y divide-line rounded-card bg-white">
            {step.items.map((entry) => (
              <li key={entry.slug}>
                <Link href={examPagePath(entry.slug)} className="press flex items-center justify-between gap-3 px-5 py-4 hover:bg-canvas">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {entry.name}
                      {entry.passRateBand && <PassRateBandPill band={entry.passRateBand} note="작년 최종 합격률 기준" />}
                    </span>
                    <span className="block text-sm text-sub">
                      {entry.examinees !== null ? `응시 ${formatCount(entry.examinees)}` : "응시 통계 없음"}
                      {entry.nextRegistration && ` · 다음 접수 ${entry.nextRegistration}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-sub" aria-hidden>
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs text-sub">한국산업인력공단 국가기술자격 종목 분류(대직무분야) 기준. 응시자 수는 응시자 순위와 같은 기준(필기, 필기가 없으면 실기)입니다. 전년 대비는 전년에도 응시자가 있던 종목끼리, 합격률은 응시자 100명 이상 종목만 비교했어요.</p>
    </div>
  );
}
