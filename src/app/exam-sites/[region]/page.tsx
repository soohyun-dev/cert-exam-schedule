import { notFound } from "next/navigation";
import Link from "@/components/common/Link";
import { SiteNotice } from "@/components/sites/SiteNotice";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import { decodeSlug, getExamSites } from "@/lib/data/repository";
import { pageMetadata } from "@/lib/seo/metadata";
import { mapSearchUrl, SITE_REGIONS, siteRegionPath, siteRegionSlugOf, SITES_INDEX_PATH, type ExamSite } from "@/lib/sites/sites";

export const dynamicParams = false;

export function generateStaticParams() {
  const regions = new Set(getExamSites()?.sites.map((site) => site.region));
  return SITE_REGIONS.filter((region) => regions.has(region)).map((region) => ({ region: siteRegionSlugOf(region) }));
}

async function regionOf(params: PageProps<"/exam-sites/[region]">["params"]) {
  const slug = decodeSlug((await params).region);
  return SITE_REGIONS.find((region) => siteRegionSlugOf(region) === slug) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/exam-sites/[region]">) {
  const region = await regionOf(params);
  if (!region) return {};
  const count = getExamSites()?.sites.filter((site) => site.region === region).length ?? 0;
  return pageMetadata({
    title: `${region} 자격증 시험장 ${count}곳 | 국가자격시험장·디지털시험센터 주소`,
    description: `${region} 지역 한국산업인력공단 국가자격시험장과 디지털시험센터 ${count}곳의 주소, 찾아가는 길, 전화번호.`,
    path: siteRegionPath(region),
  });
}

/** 시·군·구별로 묶기 (주소 순서 유지) */
function byDistrict(sites: ExamSite[]): [district: string, sites: ExamSite[]][] {
  const groups = new Map<string, ExamSite[]>();
  for (const site of sites) groups.set(site.district, [...(groups.get(site.district) ?? []), site]);
  return [...groups];
}

export default async function ExamSitesRegionPage({ params }: PageProps<"/exam-sites/[region]">) {
  const region = await regionOf(params);
  const snapshot = getExamSites();
  if (!region || !snapshot) notFound();
  const sites = snapshot.sites.filter((site) => site.region === region);
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-8">
      <PageHeader back={{ href: "/exam-sites", label: "시험장 찾기" }} title={`${region} 시험장 ${sites.length}곳`} description="공단 상설시험장과 디지털시험센터예요. 주소를 누르면 지도에서 열려요." />
      <SiteNotice fetchedAt={snapshot.fetchedAt} />
      <nav aria-label="다른 지역" className="flex flex-wrap gap-2">
        <Link href={SITES_INDEX_PATH} className="press rounded-full bg-white px-3 py-1.5 text-sm font-semibold hover:bg-line">
          ← 전체 지역
        </Link>
      </nav>
      {byDistrict(sites).map(([district, items]) => (
        <section key={district} className="space-y-3" aria-labelledby={`district-${district}`}>
          <SectionHeader id={`district-${district}`} title={district} />
          <ul className="space-y-3">
            {items.map((site) => (
              <li key={site.address} className="space-y-1.5 rounded-card bg-white p-5">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {site.name}
                  <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-sub">{site.kind}</span>
                  {site.parking && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn">{site.parking}</span>}
                </p>
                <a href={mapSearchUrl(site.address)} target="_blank" rel="noopener" className="block text-sm text-brand-strong hover:underline">
                  {site.address} ↗
                </a>
                {site.guide && <p className="text-sm text-sub">{site.guide}</p>}
                {site.tel && (
                  <a href={`tel:${site.tel}`} className="num inline-block text-sm text-sub hover:underline">
                    {site.tel}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
