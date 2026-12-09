import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  /** 제목 오른쪽 (버튼, 링크 등) */
  action?: ReactNode;
}

/** 페이지 맨 위 제목 영역 */
export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="text-[13px] font-semibold text-brand-strong">{eyebrow}</p>}
        <h1 className="mt-0.5 text-[26px] leading-tight font-bold tracking-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2 text-[15px] text-sub">{description}</p>}
      </div>
      {action}
    </header>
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
