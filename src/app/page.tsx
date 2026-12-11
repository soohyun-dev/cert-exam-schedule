import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd } from "@/components/common/JsonLd";
import { FinderPromo } from "@/components/finder/FinderPromo";
import { DataStatusCard } from "@/components/freshness/DataStatusCard";
import { GradeDirectory } from "@/components/home/GradeDirectory";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSchedule } from "@/components/home/HomeSchedule";
import { POPULAR_PROFESSIONAL, POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { getDataStatus, getQualifications, getRoundGroups, getSeasonYears } from "@/lib/data/repository";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { groupsStillShown } from "@/lib/schedule/roundGroups";
import { websiteJsonLd } from "@/lib/seo/jsonLd";
import { SITE } from "@/lib/site";

export default function Home() {
  const now = new Date();
  const thisYear = seoulYear(now);
  const renderedOn = toSeoulDate(now);
  const dataStatus = getDataStatus();

  return (
    <>
      {/* 등장 애니메이션(transform)을 쓰는 본문 밖에 둔다: 그 안에선 fixed가 화면이 아니라 본문 기준이 된다 */}
      <FinderPromo />
      <div className="animate-rise space-y-12">
      <JsonLd data={websiteJsonLd(SITE)} />
      <HomeSchedule groups={groupsStillShown(getRoundGroups(thisYear), renderedOn)} hero={<HomeHero popularNames={POPULAR_QUALIFICATIONS} professionalNames={POPULAR_PROFESSIONAL} seasonYears={getSeasonYears()} checkedAt={dataStatus.checkedAt} />} renderedOn={renderedOn} />
      <AdSlot placement="home-middle" />
      <GradeDirectory qualifications={getQualifications()} />
      <DataStatusCard status={dataStatus} />
      </div>
    </>
  );
}
