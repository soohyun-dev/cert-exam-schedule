import Link from "@/components/common/Link";
import { CompareBasketButton } from "@/components/compare/CompareBasketButton";
import { KakaoShareButton } from "@/components/common/KakaoShareButton";
import { ShareButton } from "@/components/common/ShareButton";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { PageHeader } from "@/components/ui/headers";
import { aliasesOf } from "@/lib/data/aliases";
import type { Qualification } from "@/lib/data/types";
import { gradeTitleOf, seasonPagePath } from "@/lib/schedule/season";

/** 머리의 버튼 줄. 모바일 행동 바가 이 줄이 지나갔는지 본다 */
export const EXAM_ACTIONS_ID = "exam-actions";

interface ExamHeaderProps {
  qualification: Qualification;
  year: number;
  /** 제목의 연도 부분. 올해가 끝났으면 내년을 앞세운다. 예: "2027 예상·2026" */
  titleYear: string;
  /** 카톡 공유 카드에 쓸 다음 일정 한 줄. 예: "2027년 제1회 필기 원서접수 시작 D-3" (빌드 날짜 기준, 매일 배포) */
  shareSummary: string;
}

export function ExamHeader({ qualification, year, titleYear, shareSummary }: ExamHeaderProps) {
  const { name, grade, field, subField } = qualification;
  const fieldText = subField && subField !== field ? `${field} · ${subField}` : field;
  const aliases = aliasesOf(name);

  return (
    <div className="space-y-3">
      <nav aria-label="breadcrumb" className="text-[13px] text-sub">
        <Link href="/" className="hover:text-ink hover:underline">
          홈
        </Link>
        <span className="mx-1.5" aria-hidden>
          ›
        </span>
        <Link href={seasonPagePath(year, grade)} className="hover:text-ink hover:underline">
          {year} {gradeTitleOf(grade)} 시험일정
        </Link>
      </nav>
      <PageHeader
        title={
          <>
            {/* 모바일에서 "2027 예상·2026"이 가운데서 끊기지 않게 연도는 한 덩어리로 */}
            {name} 시험일정 <span className="whitespace-nowrap">{titleYear}</span>
          </>
        }
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[13px] font-semibold text-brand-strong">{grade}</span>
            <span>{fieldText}</span>
            {aliases.length > 0 && <span>· 줄여서 {aliases.map((alias) => `‘${alias}’`).join(", ")}</span>}
          </span>
        }
        action={
          <div id={EXAM_ACTIONS_ID} className="flex flex-wrap gap-2">
            <CompareBasketButton item={{ slug: qualification.slug, name }} />
            <KakaoShareButton title={`${name} 시험일정 ${year}`} description={shareSummary} />
            <ShareButton title={`${name} 시험일정 ${year}`} text={`${name} 원서접수·시험일·합격발표 일정`} />
            <FavoriteButton item={{ slug: qualification.slug, name }} />
          </div>
        }
      />
    </div>
  );
}
