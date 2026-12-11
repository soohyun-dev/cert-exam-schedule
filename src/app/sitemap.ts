import { AGE_GROUPS } from "@/lib/acquisitions/acquisitions";
import { agePagePath } from "@/lib/acquisitions/ageRanking";
import { siteRegionPath, SITES_INDEX_PATH } from "@/lib/sites/sites";
import { getFields } from "@/lib/field/entries";
import { fieldPagePath } from "@/lib/field/fields";
import type { MetadataRoute } from "next";
import { examPagePath, getAcquisitions, getExamSites, getQualifications, getStatsReport, getRefreshedAt, getSeasonYears, getYearSeason } from "@/lib/data/repository";
import { posterPagePath } from "@/lib/poster/poster";
import { monthPagePath, monthPagesOf, seasonPagePath } from "@/lib/schedule/season";
import { GRADES } from "@/lib/data/types";
import { SITE } from "@/lib/site";
import { reportPagePath } from "@/lib/stats/report";
import { RANKING_TOPICS } from "@/lib/stats/topics";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

/** 월별 시험일정 페이지가 있는 달 (페이지의 generateStaticParams와 같은 기준) */
function monthPageMonthsOf(year: number): number[] {
  const season = getYearSeason(year);
  return season ? monthPagesOf(season.groups, year) : [];
}

export default function sitemap(): MetadataRoute.Sitemap {
  // 일정이 바뀌면 스냅샷이 갱신되고 재배포되므로, 데이터 갱신 시각을 수정일로 쓴다
  const lastModified = new Date(getRefreshedAt());
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE.url, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${SITE.url}/ranking`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    ...[getStatsReport()].flatMap((report) => (report ? [{ url: `${SITE.url}${reportPagePath(report.year)}`, lastModified, changeFrequency: "yearly" as const, priority: 0.7 }] : [])),
    ...RANKING_TOPICS.map((topic) => ({ url: `${SITE.url}/ranking/${topic.slug}`, lastModified, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE.url}/kit`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE.url}/exams`, lastModified, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE.url}/open`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE.url}/field`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    ...(getAcquisitions() ? AGE_GROUPS.map((group) => ({ url: `${SITE.url}${agePagePath(group)}`, lastModified, changeFrequency: "monthly" as const, priority: 0.5 })) : []),
    { url: `${SITE.url}${SITES_INDEX_PATH}`, lastModified, changeFrequency: "weekly", priority: 0.6 },
    ...[...new Set(getExamSites()?.sites.map((site) => site.region))].map((region) => ({ url: `${SITE.url}${siteRegionPath(region)}`, lastModified, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...getFields().map((field) => ({ url: `${SITE.url}${fieldPagePath(field.slug)}`, lastModified, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE.url}/tools/exam-checklist`, lastModified, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE.url}/tools/eligibility`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.url}/tools/written-exemption`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.url}/finder`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.url}/compare`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE.url}/calendar`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE.url}/about`, changeFrequency: "yearly", priority: 0.3 },
  ];
  const examPages: MetadataRoute.Sitemap = getQualifications().map((q) => ({
    url: `${SITE.url}${examPagePath(q.slug)}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  const seasonPages: MetadataRoute.Sitemap = getSeasonYears().flatMap((year) => [
    { url: `${SITE.url}${seasonPagePath(year)}`, lastModified, changeFrequency: "daily" as const, priority: 0.8 },
    { url: `${SITE.url}${posterPagePath(year)}`, lastModified, changeFrequency: "weekly" as const, priority: 0.7 },
    ...GRADES.map((grade) => ({ url: `${SITE.url}${seasonPagePath(year, grade)}`, lastModified, changeFrequency: "daily" as const, priority: 0.7 })),
    ...monthPageMonthsOf(year).map((month) => ({ url: `${SITE.url}${monthPagePath(year, month)}`, lastModified, changeFrequency: "daily" as const, priority: 0.7 })),
  ]);
  return [...staticPages, ...seasonPages, ...examPages];
}
