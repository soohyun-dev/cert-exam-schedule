import Link from "@/components/common/Link";
import { WidgetBuilder } from "@/components/kit/WidgetBuilder";
import { PageHeader, SectionHeader } from "@/components/ui/headers";
import { getSeasonYears } from "@/lib/data/repository";
import { posterPagePath } from "@/lib/poster/poster";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "학원·학교·기관용 자격증 시험일정 위젯과 포스터",
  description: "학원·학교·도서관·커뮤니티 홈페이지에 자격증 시험일정 위젯을 무료로 넣으세요. 매일 큐넷 공고 기준으로 바뀌고, 한 장 포스터는 인쇄해 게시할 수 있어요.",
  path: "/kit",
});

const CARD = "space-y-4 rounded-card bg-white p-5";

/** 기관용 모음: 종목 위젯(iframe) · 한 장 포스터 · 블로그 배지 */
export default function KitPage() {
  const posterYear = getSeasonYears().at(-1);
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-10">
      <PageHeader eyebrow="학원 · 학교 · 기관" title="시험일정 위젯과 포스터" description="수강생에게 시험일정을 따로 안내하지 않아도 되게, 홈페이지에 넣거나 게시판에 붙이세요. 무료이고 가입이 필요 없어요." />

      <section className="space-y-4" aria-labelledby="kit-widget">
        <SectionHeader id="kit-widget" title="홈페이지 위젯" description="종목을 고르고 코드를 홈페이지에 붙여 넣으면, 남은 회차의 원서접수·시험·발표 일정이 매일 바뀌어 보여요." />
        <div className={CARD}>
          <WidgetBuilder />
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="kit-poster">
        <SectionHeader id="kit-poster" title="한 장 포스터" description="정기시험 접수·시험 시기를 한 장으로. 인쇄해 강의실·게시판에 붙이기 좋아요." />
        {posterYear && (
          <Link href={posterPagePath(posterYear)} className="press inline-flex rounded-full bg-white px-5 py-3 text-sm font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas">
            {posterYear} 포스터 보기 →
          </Link>
        )}
      </section>

      <section className="space-y-2" aria-labelledby="kit-badge">
        <SectionHeader id="kit-badge" title="블로그·카페 D-day 배지" description="종목 페이지 아래 '블로그·카페에 D-day 배지 붙이기'에서 코드를 복사할 수 있어요." />
      </section>

      <p className="text-xs leading-relaxed text-sub">일정은 공공데이터포털의 한국산업인력공단 공식 API로 매일 확인한 큐넷 공고 기준이에요. 정확한 내용은 큐넷 공고 원문을 확인해 주세요.</p>
    </div>
  );
}
