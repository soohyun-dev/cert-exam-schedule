import { notFound } from "next/navigation";
import Link from "@/components/common/Link";
import { SiteNotice } from "@/components/sites/SiteNotice";
import { PageHeader } from "@/components/ui/headers";
import { getExamSites } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";
import { SITE_REGIONS, siteRegionPath } from "@/lib/sites/sites";

export const metadata = pageMetadata({
  title: "자격증 시험장 찾기 | 지역별 국가자격시험장·디지털시험센터 주소",
  description: "한국산업인력공단 국가자격시험장과 디지털시험센터를 시·도별로 모았습니다. 주소, 찾아가는 길, 전화번호, 지도 링크.",
  path: "/exam-sites",
});

export default function ExamSitesPage() {
  const snapshot = getExamSites();
  if (!snapshot) notFound();
  const counts = new Map<string, number>();
  for (const site of snapshot.sites) counts.set(site.region, (counts.get(site.region) ?? 0) + 1);
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-6">
      <PageHeader title="시험장 찾기" description="지역을 고르면 공단 시험장 주소와 찾아가는 길을 보여 줘요. 접수 전에 후보를 정해 두세요." />
      <SiteNotice fetchedAt={snapshot.fetchedAt} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SITE_REGIONS.filter((region) => counts.has(region)).map((region) => (
          <li key={region}>
            <Link href={siteRegionPath(region)} className="press flex items-center justify-between rounded-card bg-white px-4 py-4 hover:bg-line">
              <span className="font-semibold">{region}</span>
              <span className="text-sm text-sub">{counts.get(region)}곳</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
