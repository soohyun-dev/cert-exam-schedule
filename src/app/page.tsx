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
      <section className="space-y-5 rounded-3xl bg-gradient-to-br from-emerald-100 via-teal-50 to-sky-100 p-6 sm:p-8">
        <div>
          <p className="text-sm font-semibold text-emerald-700">원서접수부터 합격발표까지</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">국가기술자격 시험일정</h1>
          <p className="mt-2 text-sm text-zinc-700">
            기능사·산업기사·기사·기술사 일정을 종목별로 한눈에 확인하세요.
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
