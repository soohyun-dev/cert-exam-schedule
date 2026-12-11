import { YearCalendar } from "@/components/calendar/YearCalendar";
import { LastUpdated } from "@/components/common/LastUpdated";
import { PageHeader } from "@/components/ui/headers";
import Link from "@/components/common/Link";
import { getRefreshedAt, getRoundGroups, getSeasonYears } from "@/lib/data/repository";
import { seasonPagePath } from "@/lib/schedule/season";
import { seoulYear } from "@/lib/schedule/date";
import { pageMetadata } from "@/lib/seo/metadata";

export function generateMetadata() {
  const year = seoulYear(new Date());
  return pageMetadata({
    title: `국가자격 시험 달력 ${year} | 등급별 원서접수·시험일·합격발표`,
    description: `${year}년 기능사·산업기사·기사·기술사 원서접수, 시험일, 합격발표 일정을 월별 달력으로 확인하세요.`,
    path: "/calendar",
  });
}

export default function CalendarPage() {
  const thisYear = seoulYear(new Date());
  return (
    <div className="animate-rise space-y-6">
      <PageHeader
        title="연간 시험 달력"
        description="등급을 고르고 날짜를 누르면 그날 원서접수·시험·합격발표 일정을 볼 수 있습니다."
        action={
          <nav aria-label="연도별 시험일정" className="flex flex-wrap gap-2">
            {getSeasonYears()
              .filter((year) => year >= thisYear)
              .map((year) => (
                <Link
                  key={year}
                  href={seasonPagePath(year)}
                  className="press inline-flex items-center rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
                >
                  {year} 일정 목록으로 보기
                </Link>
              ))}
          </nav>
        }
      />
      <YearCalendar groups={getRoundGroups(thisYear)} firstMonth={`${thisYear}-01`} lastMonth={`${thisYear + 1}-12`} />
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}
