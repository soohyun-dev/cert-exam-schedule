"use client";

import { formatDday } from "@/lib/schedule/date";
import { examsThisMonth, openRegistrations, UPCOMING_REGISTRATION_DAYS, upcomingRegistrations } from "@/lib/schedule/home";
import type { RoundGroup } from "@/lib/schedule/roundGroups";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { HomeSection } from "./HomeSection";
import { RoundGroupCard } from "./RoundGroupCard";

/** 마감까지 이 일수 이하면 강조 */
const URGENT_DAYS = 2;

function examHighlight(daysUntilStart: number, isNotOver: boolean): string {
  if (daysUntilStart > 0) return formatDday(daysUntilStart);
  return isNotOver ? "진행 중" : "종료";
}

/** 오늘 기준 접수 중 / 다가오는 접수 / 이번 달 시험. 현재 날짜가 필요해 브라우저에서 그린다 */
export function HomeSchedule({ groups }: { groups: RoundGroup[] }) {
  const today = useSeoulToday();
  // 실제 목록은 거의 항상 한 화면보다 길다. 자리표시를 한 화면 높이로 잡아 두면 아래 영역이 화면 밖에 있어 밀려도 CLS가 생기지 않는다.
  if (!today) return <div className="min-h-screen animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-900" aria-hidden />;

  const month = Number(today.slice(5, 7));
  const open = openRegistrations(groups, today);
  const upcoming = upcomingRegistrations(groups, today);
  const exams = examsThisMonth(groups, today);

  return (
    <div className="space-y-10">
      <HomeSection
        title="지금 원서접수 중"
        description="마감이 가까운 순입니다."
        emptyMessage="지금 원서접수 중인 시험이 없습니다."
        items={open.map(({ group, window, days }) => (
          <RoundGroupCard
            key={`${group.key}-${window.kind}`}
            group={group}
            kind={window.kind}
            period={window.period}
            highlight={days === 0 ? "오늘 마감" : `마감 ${formatDday(days)}`}
            isUrgent={days <= URGENT_DAYS}
          />
        ))}
      />
      <HomeSection
        title="다가오는 접수"
        description={`${UPCOMING_REGISTRATION_DAYS}일 안에 원서접수가 시작됩니다.`}
        emptyMessage={`${UPCOMING_REGISTRATION_DAYS}일 안에 시작하는 원서접수가 없습니다. 내년 일정은 공고되면 자동으로 반영됩니다.`}
        items={upcoming.map(({ group, window, days }) => (
          <RoundGroupCard
            key={`${group.key}-${window.kind}`}
            group={group}
            kind={window.kind}
            period={window.period}
            highlight={formatDday(days)}
          />
        ))}
      />
      <HomeSection
        title={`${month}월 시험`}
        description="이번 달에 시험 기간이 걸친 회차입니다."
        emptyMessage="이번 달에는 시험이 없습니다."
        items={exams.map(({ group, window, days }) => (
          <RoundGroupCard
            key={`${group.key}-${window.kind}`}
            group={group}
            kind={window.kind}
            period={window.period}
            highlight={examHighlight(days, window.period.end >= today)}
          />
        ))}
      />
    </div>
  );
}
