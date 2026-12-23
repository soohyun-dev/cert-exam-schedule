import { getFields } from "@/lib/field/entries";
import { fieldPagePath } from "@/lib/field/fields";
import { ExamSectionNav } from "@/components/exam/ExamSectionNav";
import { EXAM_SECTION_IDS, SECTION_SCROLL_MARGIN, type ExamSectionLink } from "@/lib/exam/sections";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ads/AdSlot";
import { JsonLd } from "@/components/common/JsonLd";
import { LastUpdated } from "@/components/common/LastUpdated";
import { BadgeEmbed } from "@/components/exam/BadgeEmbed";
import { EXAM_ALERT_ID, ExamAlerts } from "@/components/exam/ExamAlerts";
import { ExamActionBar } from "@/components/exam/ExamActionBar";
import { ExamFaq } from "@/components/exam/ExamFaq";
import { EXAM_ACTIONS_ID, ExamHeader } from "@/components/exam/ExamHeader";
import { NextEventCard } from "@/components/exam/NextEventCard";
import { StatsSection } from "@/components/exam/StatsSection";
import { acquisitionSummary } from "@/lib/acquisitions/ageRanking";
import { ExamInfoSection } from "@/components/exam/ExamInfoSection";
import { ExamDisqualifications } from "@/components/exam/ExamDisqualifications";
import { EligibilityLink } from "@/components/eligibility/EligibilityLink";
import { EXEMPTION_SECTION_ID, ExemptionCalculator } from "@/components/exemption/ExemptionCalculator";
import { ExamPlanner } from "@/components/planner/ExamPlanner";
import { RelatedQualifications } from "@/components/exam/RelatedQualifications";
import { QnetNotice } from "@/components/exam/QnetNotice";
import { YearSection } from "@/components/exam/YearSection";
import { GradeSeasonLinks } from "@/components/season/GradeSeasonLinks";
import {
  decodeSlug,
  examPagePath,
  getCalendarEvents,
  getDisqualifications,
  getRegionCounts,
  getAcquisitionInfo,
  getAcquisitions,
  getExamSchedule,
  getQualificationStats,
  getQualificationBySlug,
  getQualifications,
  getRelatedQualifications,
  getYearRounds,
  type ExamSchedule,
  type YearSchedule,
} from "@/lib/data/repository";
import { categoryOf, PROFESSIONAL_GRADE, type ExamRound, type Grade, type IsoDate } from "@/lib/data/types";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";
import { gradeTitleOf, seasonPagePath } from "@/lib/schedule/season";
import { pageMetadata } from "@/lib/seo/metadata";
import { examFaqs } from "@/lib/seo/faq";
import { aliasesOf, nameWithAlias } from "@/lib/data/aliases";
import { estimateRounds } from "@/lib/schedule/estimate";
import { headlineOf } from "@/lib/schedule/headline";
import { breadcrumbJsonLd, examEventsJsonLd, faqPageJsonLd } from "@/lib/seo/jsonLd";
import { searchYearLabel, searchYearOf, type SearchYear } from "@/lib/seo/searchYear";
import { SITE } from "@/lib/site";

// 전 종목을 스냅샷으로 빌드 때 모두 생성한다. 목록에 없는 slug는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

/** 카톡 공유 카드 설명: 다음 일정과 D-day, 없으면 일반 안내 */
/** 제목이 앞세우는 해(올해 시험이 모두 끝났으면 내년)의 회차표를 먼저 보여 준다 */
function yearsInReadingOrder(years: YearSchedule[], leadYear: number): YearSchedule[] {
  return [...years].sort((a, b) => Number(b.year === leadYear) - Number(a.year === leadYear));
}

function shareSummaryOf({ years }: ExamSchedule, today: IsoDate): string {
  const headline = headlineOf(years.flatMap((y) => y.rounds), today);
  const summary = "원서접수·시험일·합격발표 일정을 한눈에";
  return headline ? `${headline.roundTitle} ${headline.label} ${headline.dday} · ${summary}` : summary;
}

/** 공고 전인 해만 직전 해 일정으로 예상 시기를 만든다 */
const withoutDescription = (round: ExamRound): ExamRound => ({ ...round, description: "" });

function estimateOf(jmCd: string, { year, rounds, isUnavailable, announcement }: YearSchedule) {
  const isAwaitingAnnouncement = rounds.length === 0 && !isUnavailable && !announcement?.notHeld;
  return isAwaitingAnnouncement ? estimateRounds(getYearRounds(jmCd, year - 1)) : [];
}

/** 설명문 앞머리: 앞세운 해의 회차 수, 공고 전이면 예상 시기 안내 */
function scheduleSummaryOf(years: YearSchedule[], { year, baseYear, isEstimate }: SearchYear): string {
  if (isEstimate) return `${year}년 일정은 공고 전이라 ${baseYear}년 일정 기준 예상 시기(참고)를 함께 보여 드려요. `;
  const roundCount = years.find((y) => y.year === year)?.rounds.length ?? 0;
  return roundCount > 0 ? `${year}년 총 ${roundCount}회 시행. ` : "";
}

/** 국가전문자격은 필기·실기가 아니라 1차·2차로 부른다 */
function stageWordsOf(grade: Grade): string {
  return grade === PROFESSIONAL_GRADE ? "1차·2차" : "필기·실기";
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

  const now = new Date();
  const year = seoulYear(now);
  const { years } = getExamSchedule(qualification.jmCd, year);
  const searchYear = searchYearOf(years, year, toSeoulDate(now));
  return pageMetadata({
    title: `${nameWithAlias(qualification.name)} 시험일정 ${searchYearLabel(searchYear)} | 원서접수·시험일·합격발표`,
    description: `${scheduleSummaryOf(years, searchYear)}${describedName(qualification.name)} 회차별 ${stageWordsOf(qualification.grade)} 원서접수, 시험일, 합격자 발표일과 D-day를 한눈에 확인하고 캘린더에 추가하세요.`,
    path: examPagePath(qualification.slug),
    hasOwnImage: true,
  });
}

/** 분야별 자격증 페이지가 있는 분야면 그 주소 (국가전문자격·종목 적은 분야는 없음) */
function fieldHrefOf(field: string, grade: Grade): string | null {
  if (grade === PROFESSIONAL_GRADE) return null;
  const page = getFields().find((candidate) => candidate.name === field);
  return page ? fieldPagePath(page.slug) : null;
}

/** 이 종목 페이지에 있는 섹션만 칩으로 (화면에 없는 섹션 칩은 눌러도 갈 곳이 없음) */
function sectionLinksOf({
  isTechnical,
  hasExamInfo,
  hasStats,
  hasDisqualifications,
}: {
  isTechnical: boolean;
  hasExamInfo: boolean;
  hasStats: boolean;
  hasDisqualifications: boolean;
}): ExamSectionLink[] {
  return [
    { id: EXAM_SECTION_IDS.schedule, label: "회차 일정" },
    ...(hasExamInfo ? [{ id: EXAM_SECTION_IDS.examInfo, label: "시험 과목" }] : []),
    { id: EXAM_ALERT_ID, label: "알림 받기", isPinnedOnWide: true },
    { id: EXAM_SECTION_IDS.planner, label: "플래너" },
    ...(isTechnical ? [{ id: EXEMPTION_SECTION_ID, label: "필기 면제" }] : []),
    ...(hasStats ? [{ id: EXAM_SECTION_IDS.stats, label: "응시 현황" }] : []),
    ...(hasDisqualifications ? [{ id: EXAM_SECTION_IDS.disqualifications, label: "결격사유" }] : []),
    { id: EXAM_SECTION_IDS.faq, label: "자주 묻는 질문" },
  ];
}

/** 취득자 연령대·성별 한 줄 (취득자가 적은 종목은 없음) */
function acquirersOf(jmCd: string) {
  const snapshot = getAcquisitions();
  const summary = acquisitionSummary(snapshot?.items[jmCd]);
  return snapshot && summary ? { period: `${snapshot.fromYear}~${snapshot.toYear}년`, summary } : null;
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
  // 브라우저 컴포넌트로 보내는 회차엔 API 설명 원문을 뺀다 (구조화 데이터에만 쓰고, 상시 시험은 회차 40여 개라 페이지가 수 KB 커짐)
  const clientRounds = rounds.map(withoutDescription);
  const stats = getQualificationStats(qualification.jmCd);
  const examInfo = getAcquisitionInfo(qualification.jmCd);
  const disqualifications = getDisqualifications(qualification.name);
  const isTechnical = categoryOf(qualification.grade) === "T";
  const searchYear = searchYearOf(schedule.years, year, renderedOn);
  const faqs = examFaqs(qualification.name, schedule.years, stats, aliasesOf(qualification.name), categoryOf(qualification.grade), examInfo?.info ?? null);

  return (
    <article className="animate-rise space-y-8 pb-16 lg:pb-0">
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
      <ExamHeader
        qualification={qualification}
        year={year}
        titleYear={searchYearLabel(searchYear)}
        shareSummary={shareSummaryOf(schedule, renderedOn)}
        fieldHref={fieldHrefOf(qualification.field, qualification.grade)} />
      <ExamSectionNav sections={sectionLinksOf({ isTechnical, hasExamInfo: Boolean(examInfo), hasStats: Boolean(stats), hasDisqualifications: Boolean(disqualifications) })} />
      {/*
       * 모바일: 다음 일정 → 회차표·통계 → 캘린더·안내 순서.
       * lg~xl: 다음 일정·캘린더를 위에 나란히, 회차표는 아래 전체 너비(표가 잘리지 않게), 안내는 맨 아래.
       *   (안내까지 캘린더 옆에 두면 오른쪽만 길어져 다음 일정 카드가 텅 빈 채 늘어난다)
       * 2xl: 왼쪽에 회차표·통계, 오른쪽 열에 다음 일정과 캘린더·안내(스크롤해도 따라옴).
       */}
      <div className="grid grid-cols-1 gap-8 [grid-template-areas:'next'_'main'_'side'] lg:grid-cols-2 lg:gap-4 lg:[grid-template-areas:'next_side'_'main_main'_'more_more'] 2xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-rows-[auto_1fr] 2xl:gap-x-8 2xl:[grid-template-areas:'main_next'_'main_side']">
        <div className="[grid-area:next] lg:*:h-full">
          <NextEventCard rounds={clientRounds} nextYear={year + 1} qualificationName={qualification.name} isTechnical={isTechnical} />
        </div>
        <div className="min-w-0 space-y-10 [grid-area:main] lg:mt-6 2xl:mt-0">
          <div id={EXAM_SECTION_IDS.schedule} className={`space-y-10 ${SECTION_SCROLL_MARGIN}`}>
            {yearsInReadingOrder(schedule.years, searchYear.year).map((yearSchedule) => (
              <YearSection
                key={yearSchedule.year}
                schedule={yearSchedule}
                qualificationName={qualification.name}
                renderedOn={renderedOn}
                estimate={estimateOf(qualification.jmCd, yearSchedule)}
              />
            ))}
          </div>
          {examInfo && <ExamInfoSection name={qualification.name} info={examInfo.info} />}
          <ExamPlanner slug={qualification.slug} qualificationName={qualification.name} rounds={clientRounds} />
          {isTechnical && <ExemptionCalculator qualificationName={qualification.name} rounds={clientRounds} />}
          {stats && <StatsSection name={qualification.name} stats={stats} regions={getRegionCounts(qualification.jmCd, stats.year)} acquirers={acquirersOf(qualification.jmCd)} />}
          {disqualifications && <ExamDisqualifications name={qualification.name} {...disqualifications} />}
          <RelatedQualifications current={qualification} related={getRelatedQualifications(qualification)} />
          <ExamFaq name={qualification.name} faqs={faqs} />
        </div>
        {/* lg~xl에서는 aside를 풀어(contents) 캘린더와 안내를 각자의 칸에 둔다 */}
        <aside className="space-y-4 [grid-area:side] lg:contents 2xl:sticky 2xl:top-20 2xl:block 2xl:self-start" aria-label="캘린더와 안내">
          <div className="lg:[grid-area:side]">
            <ExamAlerts slug={qualification.slug} qualificationName={qualification.name} rounds={clientRounds} events={calendarEvents} renderedOn={renderedOn} />
          </div>
          <div className="space-y-4 lg:mt-6 lg:[grid-area:more] 2xl:mt-0">
            <GradeSeasonLinks grade={qualification.grade} year={year} />
            <EligibilityLink grade={qualification.grade} />
            <BadgeEmbed slug={qualification.slug} qualificationName={qualification.name} />
            <QnetNotice />
            <AdSlot placement="exam-bottom" />
          </div>
        </aside>
      </div>
      <ExamActionBar
        item={{ slug: qualification.slug, name: qualification.name }}
        shareTitle={`${qualification.name} 시험일정 ${year}`}
        shareText={`${qualification.name} 원서접수·시험일·합격발표 일정`}
        watchId={EXAM_ACTIONS_ID}
        alertAnchorId={EXAM_ALERT_ID}
      />
      <LastUpdated at={schedule.fetchedAt} />
    </article>
  );
}

