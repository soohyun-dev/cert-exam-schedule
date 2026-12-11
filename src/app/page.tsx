import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd } from "@/components/common/JsonLd";
import { DataStatusCard } from "@/components/freshness/DataStatusCard";
import { GradeDirectory } from "@/components/home/GradeDirectory";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSchedule } from "@/components/home/HomeSchedule";
import { POPULAR_PROFESSIONAL, POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { getDataStatus, getQualifications, getRegistrationOpenings, getRoundGroups, getSeasonYears } from "@/lib/data/repository";
import type { IsoDate } from "@/lib/data/types";
import { HOME_OPENING_DAYS, type RegistrationOpening } from "@/lib/registration/opening";
import { addDays, seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { groupsStillShown } from "@/lib/schedule/roundGroups";
import { websiteJsonLd } from "@/lib/seo/jsonLd";
import { SITE } from "@/lib/site";

/** 홈은 띠 하나만 쓰므로 빌드 날 기준 HOME_OPENING_DAYS 안에 열리는 접수만, 종목 예시 없이 보낸다(홈 무게) */
function homeOpenings(thisYear: number, renderedOn: IsoDate): RegistrationOpening[] {
  const until = addDays(renderedOn, HOME_OPENING_DAYS);
  return getRegistrationOpenings(thisYear, renderedOn)
    .filter((opening) => opening.start >= renderedOn && opening.start <= until)
    .map((opening) => ({ ...opening, examples: [] }));
}

export default function Home() {
  const now = new Date();
  const thisYear = seoulYear(now);
  const renderedOn = toSeoulDate(now);
  const dataStatus = getDataStatus();

  return (
    <div className="animate-rise space-y-12">
      <JsonLd data={websiteJsonLd(SITE)} />
      <HomeSchedule groups={groupsStillShown(getRoundGroups(thisYear), renderedOn)} hero={<HomeHero popularNames={POPULAR_QUALIFICATIONS} professionalNames={POPULAR_PROFESSIONAL} seasonYears={getSeasonYears()} checkedAt={dataStatus.checkedAt} />} renderedOn={renderedOn} openings={homeOpenings(thisYear, renderedOn)} />
      <AdSlot placement="home-middle" />
      <GradeDirectory qualifications={getQualifications()} />
      <DataStatusCard status={dataStatus} />
    </div>
  );
}
