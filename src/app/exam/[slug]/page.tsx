import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { BadgeEmbed } from "@/components/exam/BadgeEmbed";
import { CalendarActions } from "@/components/exam/CalendarActions";
import { ExamFaq } from "@/components/exam/ExamFaq";
import { ExamHeader } from "@/components/exam/ExamHeader";
import { NextEventCard } from "@/components/exam/NextEventCard";
import { StatsSection } from "@/components/exam/StatsSection";
import { ExamPlanner } from "@/components/planner/ExamPlanner";
import { RelatedQualifications } from "@/components/exam/RelatedQualifications";
import { QnetNotice } from "@/components/exam/QnetNotice";
import { YearSection } from "@/components/exam/YearSection";
import { GradeSeasonLinks } from "@/components/season/GradeSeasonLinks";
import {
  decodeSlug,
  examPagePath,
  getCalendarEvents,
  getExamSchedule,
  getQualificationStats,
  getQualificationBySlug,
  getQualifications,
  getRelatedQualifications,
  getYearRounds,
  type ExamSchedule,
  type YearSchedule,
} from "@/lib/data/repository";
import type { IsoDate } from "@/lib/data/types";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { gradeTitleOf, seasonPagePath } from "@/lib/schedule/season";
import { pageMetadata } from "@/lib/seo/metadata";
import { examFaqs } from "@/lib/seo/faq";
import { aliasesOf, nameWithAlias } from "@/lib/data/aliases";
import { estimateRounds } from "@/lib/schedule/estimate";
import { headlineOf } from "@/lib/schedule/headline";
import { breadcrumbJsonLd, examEventsJsonLd, faqPageJsonLd } from "@/lib/seo/jsonLd";
import { SITE } from "@/lib/site";

// 전 종목을 스냅샷으로 빌드 때 모두 생성한다. 목록에 없는 slug는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

/** 카톡 공유 카드 설명: 다음 일정과 D-day, 없으면 일반 안내 */
function shareSummaryOf({ years }: ExamSchedule, today: IsoDate): string {
  const headline = headlineOf(years.flatMap((y) => y.rounds), today);
  const summary = "원서접수·시험일·합격발표 일정을 한눈에";
  return headline ? `${headline.roundTitle} ${headline.label} ${headline.dday} · ${summary}` : summary;
}

/** 공고 전인 해만 직전 해 일정으로 예상 시기를 만든다 */
function estimateOf(jmCd: string, { year, rounds, isUnavailable }: YearSchedule) {
  return rounds.length === 0 && !isUnavailable ? estimateRounds(getYearRounds(jmCd, year - 1)) : [];
}

/** 설명문용: "정보처리기사(정처기·…)" */
function describedName(name: string): string {
  const aliases = aliasesOf(name);
  return aliases.length > 0 ? `${name}(${aliases.join("·")})` : name;
}

async function findQualification(params: PageProps<"/exam/[slug]">["params"]) {
  const { slug } = await params;
  return getQualificationBySlug(decodeSlug(slug));
}

export async function generateMetadata({ params }: PageProps<"/exam/[slug]">): Promise<Metadata> {
  const qualification = await findQualification(params);
  if (!qualification) return {};

  const year = seoulYear(new Date());
  const roundCount = getExamSchedule(qualification.jmCd, year).years.find((y) => y.year === year)?.rounds.length ?? 0;
  const roundSummary = roundCount > 0 ? `${year}년 총 ${roundCount}회 시행. ` : "";
  return pageMetadata({
    title: `${nameWithAlias(qualification.name)} 시험일정 ${year} | 원서접수·시험일·합격발표`,
    description: `${roundSummary}${describedName(qualification.name)} 회차별 필기·실기 원서접수, 시험일, 합격자 발표일과 D-day를 한눈에 확인하고 캘린더에 추가하세요.`,
    path: examPagePath(qualification.slug),
  });
}

export default async function ExamPage({ params }: PageProps<"/exam/[slug]">) {
  const qualification = await findQualification(params);
  if (!qualification) notFound();

  const now = new Date();
  const year = seoulYear(now);
  const schedule = getExamSchedule(qualification.jmCd, year);
  const renderedOn = toSeoulDate(now);
  const calendarEvents = getCalendarEvents(qualification, year);
  const pageUrl = `${SITE.url}${examPagePath(qualification.slug)}`;
  const rounds = schedule.years.flatMap((y) => y.rounds);
  const stats = getQualificationStats(qualification.jmCd);
  const faqs = examFaqs(qualification.name, schedule.years, stats, aliasesOf(qualification.name));

  return (
    <article className="animate-rise space-y-8">
      <JsonLd
        data={[
          ...examEventsJsonLd(qualification, rounds, pageUrl, renderedOn),
          breadcrumbJsonLd([
            { name: SITE.name, url: SITE.url },
            { name: `${year} ${gradeTitleOf(qualification.grade)} 시험일정`, url: `${SITE.url}${seasonPagePath(year, qualification.grade)}` },
            { name: qualification.name, url: pageUrl },
          ]),
          faqPageJsonLd(faqs),
        ]}
      />
      <ExamHeader qualification={qualification} year={year} shareSummary={shareSummaryOf(schedule, renderedOn)} />
      {/*
       * 모바일: 다음 일정 → 회차표·통계 → 캘린더·안내 순서.
       * lg~xl: 다음 일정·캘린더를 위에 나란히, 회차표는 아래 전체 너비(표가 잘리지 않게), 안내는 맨 아래.
       *   (안내까지 캘린더 옆에 두면 오른쪽만 길어져 다음 일정 카드가 텅 빈 채 늘어난다)
       * 2xl: 왼쪽에 회차표·통계, 오른쪽 열에 다음 일정과 캘린더·안내(스크롤해도 따라옴).
       */}
      <div className="grid grid-cols-1 gap-8 [grid-template-areas:'next'_'main'_'side'] lg:grid-cols-2 lg:gap-4 lg:[grid-template-areas:'next_side'_'main_main'_'more_more'] 2xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-rows-[auto_1fr] 2xl:gap-x-8 2xl:[grid-template-areas:'main_next'_'main_side']">
        <div className="[grid-area:next] lg:*:h-full">
          <NextEventCard rounds={rounds} nextYear={year + 1} qualificationName={qualification.name} />
        </div>
        <div className="min-w-0 space-y-10 [grid-area:main] lg:mt-6 2xl:mt-0">
          {schedule.years.map((yearSchedule) => (
            <YearSection
              key={yearSchedule.year}
              schedule={yearSchedule}
              qualificationName={qualification.name}
              renderedOn={renderedOn}
              estimate={estimateOf(qualification.jmCd, yearSchedule)}
            />
          ))}
          <ExamPlanner slug={qualification.slug} qualificationName={qualification.name} rounds={rounds} />
          {stats && <StatsSection name={qualification.name} stats={stats} />}
          <RelatedQualifications current={qualification} related={getRelatedQualifications(qualification)} />
          <ExamFaq name={qualification.name} faqs={faqs} />
        </div>
        {/* lg~xl에서는 aside를 풀어(contents) 캘린더와 안내를 각자의 칸에 둔다 */}
        <aside className="space-y-4 [grid-area:side] lg:contents 2xl:sticky 2xl:top-8 2xl:block 2xl:self-start" aria-label="캘린더와 안내">
          <div className="lg:[grid-area:side]">
            <CalendarActions slug={qualification.slug} qualificationName={qualification.name} events={calendarEvents} renderedOn={renderedOn} />
          </div>
          <div className="space-y-4 lg:mt-6 lg:[grid-area:more] 2xl:mt-0">
            <GradeSeasonLinks grade={qualification.grade} year={year} />
            <BadgeEmbed slug={qualification.slug} qualificationName={qualification.name} />
            <QnetNotice />
            <AdSlot placement="exam-bottom" />
          </div>
        </aside>
      </div>
      <LastUpdated at={schedule.fetchedAt} />
    </article>
  );
}

