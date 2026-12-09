import { AdSlot } from "@/components/ads/AdSlot";
import { DataStatusCard } from "@/components/freshness/DataStatusCard";
import { GradeDirectory } from "@/components/home/GradeDirectory";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSchedule } from "@/components/home/HomeSchedule";
import { POPULAR_PROFESSIONAL, POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { getDataStatus, getQualifications, getRoundGroups, getSearchItems } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

export default function Home() {
  const thisYear = seoulYear(new Date());
  const dataStatus = getDataStatus();

  return (
    <div className="animate-rise space-y-12">
      <HomeSchedule groups={getRoundGroups(thisYear)} hero={<HomeHero searchItems={getSearchItems()} popularNames={POPULAR_QUALIFICATIONS} professionalNames={POPULAR_PROFESSIONAL} checkedAt={dataStatus.checkedAt} />} />
      <AdSlot placement="home-middle" />
      <GradeDirectory qualifications={getQualifications()} />
      <DataStatusCard status={dataStatus} />
    </div>
  );
}
