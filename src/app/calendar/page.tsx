import type { Metadata } from "next";
import { YearCalendar } from "@/components/calendar/YearCalendar";
import { LastUpdated } from "@/components/common/LastUpdated";
import { getRefreshedAt, getRoundGroups } from "@/lib/data/repository";
import { seoulYear } from "@/lib/schedule/date";

export function generateMetadata(): Metadata {
  const year = seoulYear(new Date());
  return {
    title: `국가기술자격 시험 달력 ${year} | 등급별 원서접수·시험일·합격발표`,
    description: `${year}년 기능사·산업기사·기사·기술사 원서접수, 시험일, 합격발표 일정을 월별 달력으로 확인하세요.`,
    alternates: { canonical: "/calendar" },
  };
}

export default function CalendarPage() {
  const thisYear = seoulYear(new Date());
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">연간 시험 달력</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          등급을 고르고 날짜를 누르면 그날 원서접수·시험·합격발표 일정을 볼 수 있습니다.
        </p>
      </header>
      <YearCalendar groups={getRoundGroups(thisYear)} firstMonth={`${thisYear}-01`} lastMonth={`${thisYear + 1}-12`} />
      <LastUpdated at={getRefreshedAt()} />
    </div>
  );
}
