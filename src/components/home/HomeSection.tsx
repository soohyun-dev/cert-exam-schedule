"use client";

import { useState, type ReactNode } from "react";
import { SectionHeader } from "@/components/ui/headers";

/** 처음 보여줄 카드 수. 넓은 화면의 4열에도 두 줄이 차도록 8 */
const INITIAL_VISIBLE = 8;
const GRID = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";
const MORE_BUTTON =
  "w-full rounded-card bg-white py-3 text-sm font-semibold text-sub hover:text-ink";

export interface HomeSubgroup {
  key: string;
  /** 예: "진행 중" */
  label: string;
  /** 라벨 앞 점 색 (Tailwind 배경 클래스) */
  dotClass: string;
  items: ReactNode[];
  /** 처음엔 접어 둘지 (예: 끝난 시험) */
  isInitiallyCollapsed?: boolean;
}

interface HomeSectionProps {
  /** 요약 타일에서 이동해 올 앵커 */
  id: string;
  title: string;
  description: string;
  emptyMessage: string;
  /** 렌더링된 카드들. subgroups를 주면 무시 */
  items?: ReactNode[];
  /** 상태별로 나눠 보여줄 때 */
  subgroups?: HomeSubgroup[];
}

/** 메인의 일정 목록 한 섹션. 많으면 처음엔 일부만 보여준다 */
export function HomeSection({
  id,
  title,
  description,
  emptyMessage,
  items = [],
  subgroups,
}: HomeSectionProps) {
  const total = subgroups
    ? subgroups.reduce((sum, group) => sum + group.items.length, 0)
    : items.length;

  return (
    <section id={id} className="scroll-mt-20 space-y-4" aria-label={title}>
      <SectionHeader
        title={
          <>
            {title}{" "}
            {total > 0 && <span className="text-brand-strong">{total}</span>}
          </>
        }
        description={description}
      />
      {total === 0 && (
        <p className="rounded-card bg-white p-5 text-sm text-sub">
          {emptyMessage}
        </p>
      )}
      {total > 0 && !subgroups && <ExpandableGrid items={items} />}
      {total > 0 &&
        subgroups
          ?.filter((group) => group.items.length > 0)
          .map((group) => <Subgroup key={group.key} group={group} />)}
    </section>
  );
}

function ExpandableGrid({ items }: { items: ReactNode[] }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const visible = isExpanded ? items : items.slice(0, INITIAL_VISIBLE);
  const hiddenCount = items.length - visible.length;
  return (
    <>
      <ul className={GRID}>{visible}</ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className={MORE_BUTTON}
        >
          {hiddenCount}개 더 보기
        </button>
      )}
    </>
  );
}

function Subgroup({ group }: { group: HomeSubgroup }) {
  const [isOpen, setIsOpen] = useState(!group.isInitiallyCollapsed);
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 px-1 text-sm font-bold">
        <span
          className={`h-2 w-2 rounded-full ${group.dotClass}`}
          aria-hidden
        />
        {group.label}
        <span className="num font-semibold text-sub">{group.items.length}</span>
      </h3>
      {isOpen ? (
        <ExpandableGrid items={group.items} />
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={MORE_BUTTON}
          aria-expanded={false}
        >
          {group.label} {group.items.length}개 보기
        </button>
      )}
    </div>
  );
}
