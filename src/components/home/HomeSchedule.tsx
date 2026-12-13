"use client";

import { useState, type ReactNode } from "react";
import { formatDday } from "@/lib/schedule/date";
import {
  examsThisMonth,
  openRegistrations,
  passAnnouncementsOn,
  splitExamsByState,
  splitOpenByWeek,
  UPCOMING_REGISTRATION_DAYS,
  upcomingRegistrations,
  type GroupWindow,
} from "@/lib/schedule/home";
import type { ExamKind, RegistrationKind } from "@/lib/schedule/windows";
import { categoryOf, type IsoDate, type QualificationCategory } from "@/lib/data/types";
import type { RoundGroup } from "@/lib/schedule/roundGroups";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { FinderPromo } from "@/components/finder/FinderPromo";
import { MyExams } from "@/components/favorites/MyExams";
import { SegmentedControl, type SegmentOption } from "@/components/ui/SegmentedControl";
import { HomeSection, type HomeSubgroup } from "./HomeSection";
import { PassBanner } from "./PassBanner";
import { OpeningStrip } from "@/components/registration/OpeningStrip";
import { nearestOpening, type RegistrationOpening } from "@/lib/registration/opening";
import { RoundGroupCard, type CardTone } from "./RoundGroupCard";
import { SummaryTiles, type SummaryTile } from "./SummaryTiles";

type CategoryFilter = "all" | QualificationCategory;

const CATEGORY_OPTIONS: SegmentOption<CategoryFilter>[] = [
  { value: "all", label: "전체" },
  { value: "T", label: "국가기술" },
  { value: "S", label: "전문자격" },
];

/** 묶음은 한 구분의 종목만 담는다 (국가전문자격 회차는 단계 정보가 있어 국가기술 회차와 일정이 같을 수 없음) */
function filterByCategory(groups: RoundGroup[], category: CategoryFilter): RoundGroup[] {
  if (category === "all") return groups;
  return groups.filter((group) => group.grades.some((grade) => categoryOf(grade) === category));
}

/** 마감까지 이 일수 이하면 강조 */
const URGENT_DAYS = 2;

const SECTION_IDS = {
  open: "open-registrations",
  upcoming: "upcoming-registrations",
  exams: "exams-this-month",
} as const;

type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];

/** 처음 보여 줄 목록: 접수 중 → 다가오는 접수 → 이번 달 시험 중 건수가 있는 첫 목록 */
function defaultSectionOf(totals: { open: number; upcoming: number }): SectionId {
  if (totals.open > 0) return SECTION_IDS.open;
  return totals.upcoming > 0 ? SECTION_IDS.upcoming : SECTION_IDS.exams;
}

function examCards(
  items: GroupWindow<ExamKind>[],
  highlight: (days: number) => string,
  tone: CardTone,
) {
  return items.map(({ group, window, days }) => (
    <RoundGroupCard
      key={`${group.key}-${window.kind}`}
      group={group}
      kind={window.kind}
      period={window.period}
      highlight={highlight(days)}
      tone={tone}
    />
  ));
}

function openCards(items: GroupWindow<RegistrationKind>[]) {
  return items.map(({ group, window, days }) => (
    <RoundGroupCard
      key={`${group.key}-${window.kind}`}
      group={group}
      kind={window.kind}
      period={window.period}
      highlight={days === 0 ? "오늘 마감" : `마감 ${formatDday(days)}`}
      tone={days <= URGENT_DAYS ? "urgent" : "live"}
    />
  ));
}

/** 접수 중: 이번 주(일요일까지) 마감을 먼저 따로 묶고, 나머지는 "마감까지 여유"("다음 주 이후"는 다음 주쯤 마감으로 읽혀 바꿈) */
function openSubgroups(items: GroupWindow<RegistrationKind>[], today: IsoDate): HomeSubgroup[] {
  const { thisWeek, later } = splitOpenByWeek(items, today);
  return [
    { key: "this-week", label: "이번 주 마감", dotClass: "bg-bad", items: openCards(thisWeek) },
    { key: "later", label: "마감까지 여유", dotClass: "bg-brand", items: openCards(later) },
  ];
}

/** 이번 달 시험: 진행 중 → 예정 → 끝난 시험(접어 둠) 순서로 나눠 한눈에 구분되게 */
function examSubgroups(
  items: GroupWindow<ExamKind>[],
  today: IsoDate,
): HomeSubgroup[] {
  const split = splitExamsByState(items, today);
  return [
    {
      key: "ongoing",
      label: "진행 중",
      dotClass: "bg-brand",
      items: examCards(split.ongoing, () => "진행 중", "live"),
    },
    {
      key: "upcoming",
      label: "예정",
      dotClass: "bg-info",
      items: examCards(split.upcoming, formatDday, "soon"),
    },
    {
      key: "ended",
      label: "끝난 시험",
      dotClass: "bg-faint",
      items: examCards(split.ended, () => "종료", "done"),
      isInitiallyCollapsed: true,
    },
  ];
}

interface HomeScheduleProps {
  groups: RoundGroup[];
  /** 맨 위 왼쪽 영역(검색 등). 요약 타일 옆에 놓는다 */
  hero: ReactNode;
  /** 빌드 날짜. 브라우저가 오늘을 알기 전 발표 배너를 이 날짜로 그린다 */
  renderedOn: IsoDate;
  /** 곧 열리는 정기 원서접수 (접수 오픈 띠용) */
  openings: RegistrationOpening[];
}

/** 오늘 기준 요약 + 접수 중 / 다가오는 접수 / 이번 달 시험. 현재 날짜가 필요해 브라우저에서 계산한다 */
export function HomeSchedule({ groups: allGroups, hero, renderedOn, openings }: HomeScheduleProps) {
  const today = useSeoulToday();
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [chosenSection, setChosenSection] = useState<SectionId | null>(null);
  const groups = filterByCategory(allGroups, category);

  const open = today ? openRegistrations(groups, today) : [];
  const upcoming = today ? upcomingRegistrations(groups, today) : [];
  const exams = today ? examsThisMonth(groups, today) : [];
  // 맨 위 요약은 "오늘 한눈에"라 구분 선택과 관계없이 전체 기준
  const totals = today
    ? { open: openRegistrations(allGroups, today).length, upcoming: upcomingRegistrations(allGroups, today).length, exams: examsThisMonth(allGroups, today).length }
    : null;
  const month = today ? Number(today.slice(5, 7)) : null;
  const closingThisWeek = today ? splitOpenByWeek(openRegistrations(allGroups, today), today).thisWeek.length : 0;
  const activeSection = chosenSection ?? (totals ? defaultSectionOf(totals) : null);
  const selectSection = (id: string) => {
    setChosenSection(id as SectionId);
    // 모바일은 타일이 위에 있어, 고른 목록이 화면 밖이면 그 목록으로 내려 준다
    requestAnimationFrame(() => {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top > window.innerHeight * 0.6) section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const passAnnouncements = passAnnouncementsOn(allGroups, today ?? renderedOn);
  // 홈 상단 알림은 한 번에 하나: 합격발표 배너 > 접수 마감 임박 > 새 기능 안내 시트
  const isClosingSoon = today ? openRegistrations(allGroups, today).some(({ days }) => days <= URGENT_DAYS) : false;
  // 접수 오픈 띠는 발표 배너가 없을 때만 (맨 위 띠는 한 번에 하나). 상시 시험 때문에 마감 임박은 거의 늘 있어 띠를 막지 않는다
  const opening = today && passAnnouncements.length === 0 ? nearestOpening(openings, today) : null;

  const tiles: SummaryTile[] = [
    {
      targetId: SECTION_IDS.open,
      label: "접수 중",
      count: totals?.open ?? null,
      caption: closingThisWeek > 0 ? `이번 주 마감 ${closingThisWeek}건` : "마감 전에 접수하세요",
    },
    {
      targetId: SECTION_IDS.upcoming,
      label: "다가오는 접수",
      count: totals?.upcoming ?? null,
      caption: `${UPCOMING_REGISTRATION_DAYS}일 안에 시작`,
    },
    {
      targetId: SECTION_IDS.exams,
      label: month ? `${month}월 시험` : "이번 달 시험",
      count: totals?.exams ?? null,
      caption: "이번 달에 걸친 시험",
    },
  ];

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        <PassBanner announcements={passAnnouncements} />
        {opening && today && <OpeningStrip opening={opening} today={today} />}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          {hero}
          <SummaryTiles tiles={tiles} today={today} activeId={activeSection} onSelect={selectSection} />
        </div>
      </div>

      {today && <FinderPromo isSuppressed={passAnnouncements.length > 0 || isClosingSoon || opening !== null} />}

      {/* 날짜를 알기 전엔 한 화면 높이의 자리표시: 아래 영역이 화면 밖에서 밀려 CLS가 생기지 않게 */}
      {!today ? (
        <div className="skeleton min-h-screen rounded-card" aria-hidden />
      ) : (
        <>
          <MyExams today={today} />
          <SegmentedControl label="자격 구분" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} className="sm:w-[360px]" />
          {/* 위 타일에서 고른 목록 하나만, 바뀔 때 살짝 올라오며 */}
          <div key={activeSection} className="animate-step-in">
            {activeSection === SECTION_IDS.open && (
              <HomeSection
                id={SECTION_IDS.open}
                title="지금 원서접수 중"
                description="마감이 가까운 순입니다."
                emptyMessage="지금 원서접수 중인 시험이 없습니다."
                subgroups={openSubgroups(open, today)}
              />
            )}
            {activeSection === SECTION_IDS.upcoming && (
              <HomeSection
                id={SECTION_IDS.upcoming}
                title="다가오는 접수"
                description={`${UPCOMING_REGISTRATION_DAYS}일 안에 원서접수가 시작됩니다.`}
                emptyMessage={`${UPCOMING_REGISTRATION_DAYS}일 안에 시작하는 원서접수가 없습니다. 내년 일정은 공고되면 자동으로 반영됩니다.`}
                items={upcoming.map(({ group, window, days }) => (
                  <RoundGroupCard key={`${group.key}-${window.kind}`} group={group} kind={window.kind} period={window.period} highlight={formatDday(days)} tone="soon" />
                ))}
              />
            )}
            {activeSection === SECTION_IDS.exams && (
              <HomeSection
                id={SECTION_IDS.exams}
                title={`${month}월 시험`}
                description="이번 달에 시험 기간이 걸친 회차입니다."
                emptyMessage="이번 달에는 시험이 없습니다."
                subgroups={examSubgroups(exams, today)}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
