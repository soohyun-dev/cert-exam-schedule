import type { ReactNode } from "react";
import Link from "@/components/common/Link";

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  /** 제목 오른쪽 (버튼, 링크 등) */
  action?: ReactNode;
  /** 맨 위 "‹ 상위 페이지" 링크. 검색으로 바로 들어와도 갈 곳이 있게 브라우저 기록 대신 상위 주소로 감 */
  back?: { href: string; label: string };
}

/** 페이지 맨 위 제목 영역 */
export function PageHeader({ eyebrow, title, description, action, back }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {back && <BackLink {...back} />}
        {eyebrow && <p className="text-[13px] font-semibold text-brand-strong">{eyebrow}</p>}
        <h1 className="mt-0.5 text-[26px] leading-tight font-bold tracking-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2 text-[15px] text-sub">{description}</p>}
      </div>
      {action}
    </header>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="-ml-1 mb-2 inline-flex min-h-8 items-center gap-0.5 pr-2 text-sm font-semibold text-sub hover:text-ink">
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path d="M12.5 4.5 7 10l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </Link>
  );
}

interface SectionHeaderProps {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}

/** 섹션 제목 */
export function SectionHeader({ id, title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-bold tracking-tight">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-sm text-sub">{description}</p>}
      </div>
      {action}
    </div>
  );
}
