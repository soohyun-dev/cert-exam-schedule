import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd } from "@/components/common/JsonLd";
import { DataStatusCard } from "@/components/freshness/DataStatusCard";
import { GradeDirectory } from "@/components/home/GradeDirectory";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSchedule } from "@/components/home/HomeSchedule";
import { POPULAR_PROFESSIONAL, POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { getDataStatus, getQualifications, getRoundGroups, getSeasonYears } from "@/lib/data/repository";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { websiteJsonLd } from "@/lib/seo/jsonLd";
import { SITE } from "@/lib/site";

export default function Home() {
  const thisYear = seoulYear(new Date());
  const dataStatus = getDataStatus();

  return (
    <div className="animate-rise space-y-12">
      <JsonLd data={websiteJsonLd(SITE)} />
      <HomeSchedule groups={getRoundGroups(thisYear)} hero={<HomeHero popularNames={POPULAR_QUALIFICATIONS} professionalNames={POPULAR_PROFESSIONAL} seasonYears={getSeasonYears()} checkedAt={dataStatus.checkedAt} />} renderedOn={toSeoulDate(new Date())} />
      <AdSlot placement="home-middle" />
      <GradeDirectory qualifications={getQualifications()} />
      <DataStatusCard status={dataStatus} />
    </div>
  );
}
