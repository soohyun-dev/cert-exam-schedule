import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LastUpdated } from "@/components/common/LastUpdated";
import { ExamHeader } from "@/components/exam/ExamHeader";
import { NextEventCard } from "@/components/exam/NextEventCard";
import { QnetNotice } from "@/components/exam/QnetNotice";
import { YearSection } from "@/components/exam/YearSection";
import { decodeSlug, getExamSchedule, getQualificationBySlug, getQualifications } from "@/lib/data/repository";
import { seoulYear, toSeoulDate } from "@/lib/schedule/date";

// 전 종목을 스냅샷으로 빌드 때 모두 생성한다. 목록에 없는 slug는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getQualifications().map((q) => ({ slug: q.slug }));
}

async function findQualification(params: PageProps<"/exam/[slug]">["params"]) {
  const { slug } = await params;
  return getQualificationBySlug(decodeSlug(slug));
}

export async function generateMetadata({ params }: PageProps<"/exam/[slug]">): Promise<Metadata> {
  const qualification = await findQualification(params);
  if (!qualification) return {};

  const year = seoulYear(new Date());
  return {
    title: `${qualification.name} 시험일정 ${year} | 원서접수·시험일·합격발표`,
    description: `${year}년 ${qualification.name} 회차별 필기·실기 원서접수, 시험일, 합격자 발표일과 D-day를 한눈에 확인하세요.`,
    alternates: { canonical: `/exam/${qualification.slug}` },
  };
}

export default async function ExamPage({ params }: PageProps<"/exam/[slug]">) {
  const qualification = await findQualification(params);
  if (!qualification) notFound();

  const now = new Date();
  const year = seoulYear(now);
  const schedule = getExamSchedule(qualification.jmCd, year);

  return (
    <article className="space-y-8">
      <ExamHeader qualification={qualification} year={year} />
      <NextEventCard rounds={schedule.years.flatMap((y) => y.rounds)} nextYear={year + 1} />
      {schedule.years.map((yearSchedule) => (
        <YearSection
          key={yearSchedule.year}
          schedule={yearSchedule}
          qualificationName={qualification.name}
          renderedOn={toSeoulDate(now)}
        />
      ))}
      <QnetNotice />
      <LastUpdated at={schedule.fetchedAt} />
    </article>
  );
}
