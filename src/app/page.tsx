import { AdSlot } from "@/components/ads/AdSlot";
import { LastUpdated } from "@/components/common/LastUpdated";
import { GradeDirectory } from "@/components/home/GradeDirectory";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSchedule } from "@/components/home/HomeSchedule";
import { POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { getQualifications, getRefreshedAt, getRoundGroups, getSearchItems } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

export default function Home() {
  const thisYear = seoulYear(new Date());

  return (
    <div className="animate-rise space-y-12">
      <HomeSchedule groups={getRoundGroups(thisYear)} hero={<HomeHero searchItems={getSearchItems()} popularNames={POPULAR_QUALIFICATIONS} />} />
      <AdSlot placement="home-middle" />
      <GradeDirectory qualifications={getQualifications()} />
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}
