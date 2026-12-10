import Link from "next/link";
import { KakaoShareButton } from "@/components/common/KakaoShareButton";
import { ShareButton } from "@/components/common/ShareButton";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { PageHeader } from "@/components/ui/headers";
import { aliasesOf } from "@/lib/data/aliases";
import type { Qualification } from "@/lib/data/types";
import { gradeTitleOf, seasonPagePath } from "@/lib/schedule/season";

interface ExamHeaderProps {
  qualification: Qualification;
  year: number;
  /** 카톡 공유 카드에 쓸 다음 일정 한 줄. 예: "2027년 제1회 필기 원서접수 시작 D-3" (빌드 날짜 기준, 매일 배포) */
  shareSummary: string;
}

export function ExamHeader({ qualification, year, shareSummary }: ExamHeaderProps) {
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
        title={`${name} 시험일정 ${year}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[13px] font-semibold text-brand-strong">{grade}</span>
            <span>{fieldText}</span>
            {aliases.length > 0 && <span>· 줄여서 {aliases.map((alias) => `‘${alias}’`).join(", ")}</span>}
          </span>
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/compare?items=${encodeURIComponent(qualification.slug)}`}
              className="press inline-flex items-center rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas"
            >
              비교하기
            </Link>
            <KakaoShareButton title={`${name} 시험일정 ${year}`} description={shareSummary} />
            <ShareButton title={`${name} 시험일정 ${year}`} text={`${name} 원서접수·시험일·합격발표 일정`} />
            <FavoriteButton item={{ slug: qualification.slug, name }} />
          </div>
        }
      />
    </div>
  );
}
