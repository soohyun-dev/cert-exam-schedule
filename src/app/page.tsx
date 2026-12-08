import { LastUpdated } from "@/components/common/LastUpdated";
import { GradeDirectory } from "@/components/home/GradeDirectory";
import { HomeSchedule } from "@/components/home/HomeSchedule";
import { AdSlot } from "@/components/ads/AdSlot";
import { PopularQualifications } from "@/components/home/PopularQualifications";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { POPULAR_QUALIFICATIONS } from "@/lib/data/popular";
import { getQualifications, getRefreshedAt, getRoundGroups, getSearchItems } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

export default function Home() {
  const thisYear = seoulYear(new Date());

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">국가기술자격 시험일정</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            기능사·산업기사·기사·기술사 원서접수, 시험일, 합격발표를 종목별로 확인하세요.
          </p>
        </div>
        <QualificationSearch items={getSearchItems()} />
      </section>

      <HomeSchedule groups={getRoundGroups(thisYear)} />
      <AdSlot placement="home-middle" />
      <PopularQualifications names={POPULAR_QUALIFICATIONS} />
      <GradeDirectory qualifications={getQualifications()} />
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}
