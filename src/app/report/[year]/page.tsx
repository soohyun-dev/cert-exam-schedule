import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/common/Link";
import { PosterActions } from "@/components/poster/PosterActions";
import { PosterPreview } from "@/components/poster/PosterPreview";
import { ReportRankList } from "@/components/report/ReportRankList";
import { ChangeText } from "@/components/ranking/ChangeText";
import { PageHeader } from "@/components/ui/headers";
import { getStatsReport } from "@/lib/data/repository";
import { formatCount } from "@/lib/stats/format";
import { MIN_PREVIOUS_FOR_CHANGE, MIN_RECEIVED_FOR_NO_SHOW, reportFileName, reportImagePath, reportPagePath, REPORT_TOP_COUNT, type StatsReport } from "@/lib/stats/report";
import { pageMetadata } from "@/lib/seo/metadata";

// 전 종목 통계를 다 모은 해 하나만 만든다
export const dynamicParams = false;

export function generateStaticParams() {
  const report = getStatsReport();
  return report ? [{ year: String(report.year) }] : [];
}

async function reportFor(params: PageProps<"/report/[year]">["params"]): Promise<StatsReport | null> {
  const report = getStatsReport();
  return report && String(report.year) === (await params).year ? report : null;
}

export async function generateMetadata({ params }: PageProps<"/report/[year]">): Promise<Metadata> {
  const report = await reportFor(params);
  if (!report) return {};
  const top = report.growing[0];
  return pageMetadata({
    title: `${report.year} 자격증 통계 리포트 | 응시자 증가·감소·결시율 순위`,
    description: `${report.year}년 국가기술자격 필기 응시 ${formatCount(report.totals.writtenExaminees)}, 실기 응시 ${formatCount(report.totals.practicalExaminees)}. ${top ? `응시자가 가장 많이 늘어난 종목은 ${top.name}. ` : ""}응시자 증감과 결시율 순위를 한국산업인력공단 공식 통계로 정리했습니다.`,
    path: reportPagePath(report.year),
  });
}

export default async function ReportPage({ params }: PageProps<"/report/[year]">) {
  const report = await reportFor(params);
  if (!report) notFound();
  const { year, totals } = report;
  const title = `${year} 자격증 통계 리포트`;

  return (
    <div className="animate-rise space-y-10">
      <div className="print:hidden">
        <PageHeader back={{ href: "/ranking", label: "자격증 응시자 순위" }} eyebrow="한국산업인력공단 통계" title={title} description={`${year}년 국가기술자격 응시자는 얼마나, 어디로 움직였을까요?`} />
      </div>

      <ul className="grid gap-3 sm:grid-cols-3 print:hidden">
        <TotalTile label="필기 응시" value={totals.writtenExaminees} previous={totals.previous?.writtenExaminees ?? null} />
        <TotalTile label="실기 응시" value={totals.practicalExaminees} previous={totals.previous?.practicalExaminees ?? null} />
        <TotalTile label="최종 합격 (자격 취득)" value={totals.finalPassed} previous={totals.previous?.finalPassed ?? null} />
      </ul>

      <div className="grid gap-10 xl:grid-cols-2 print:hidden">
        <ReportRankList id="growing" title="응시자가 가장 많이 늘어난 종목" description={`전년 응시자 ${formatCount(MIN_PREVIOUS_FOR_CHANGE)} 이상 종목 중 TOP ${REPORT_TOP_COUNT}`} entries={report.growing} tone="up" countLabel="응시" />
        <ReportRankList id="shrinking" title="응시자가 가장 많이 줄어든 종목" description={`전년 응시자 ${formatCount(MIN_PREVIOUS_FOR_CHANGE)} 이상 종목 중 TOP ${REPORT_TOP_COUNT}`} entries={report.shrinking} tone="down" countLabel="응시" />
        <ReportRankList id="no-show" title="결시율이 높은 종목" description={`접수하고 시험장에 오지 않은 비율. 접수자 ${formatCount(MIN_RECEIVED_FOR_NO_SHOW)} 이상 종목 중 TOP ${REPORT_TOP_COUNT}`} entries={report.noShow} tone="neutral" countLabel="접수" />
        <section className="space-y-4" aria-labelledby="report-image">
          <h2 id="report-image" className="text-lg font-bold">
            한 장으로 공유하기
          </h2>
          <PosterPreview src={reportImagePath(year)} alt={`${title} 요약 이미지`} />
          <PosterActions imagePath={reportImagePath(year)} fileName={reportFileName(year)} title={title} shareText="올해 자격증 응시자 통계를 한 장으로 정리했어요" />
        </section>
      </div>

      <p className="text-xs leading-relaxed text-sub print:hidden">
        출처: 한국산업인력공단 국가기술자격 통계(공공데이터포털). 필기가 있는 종목은 필기, 없는 종목은 실기 인원 기준이에요. 결시율 = (접수자 − 응시자) ÷ 접수자.{" "}
        <Link href="/ranking" className="font-semibold text-brand-strong hover:underline">
          응시자 순위 전체 보기
        </Link>
      </p>
    </div>
  );
}

function TotalTile({ label, value, previous }: { label: string; value: number; previous: number | null }) {
  return (
    <li className="rounded-card bg-white p-5">
      <p className="text-sm font-semibold text-sub">{label}</p>
      <p className="num mt-1 text-[28px] leading-tight font-bold">{formatCount(value)}</p>
      <ChangeText current={value} previous={previous} />
    </li>
  );
}
