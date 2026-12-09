import { GRADES, type Grade } from "@/lib/data/types";

interface GradeFilterProps {
  value: Grade | null;
  onChange: (grade: Grade | null) => void;
  /** 보여 줄 등급 (기본: 전체 등급) */
  grades?: Grade[];
}

export function GradeFilter({ value, onChange, grades = GRADES }: GradeFilterProps) {
  const options: { label: string; grade: Grade | null }[] = [
    { label: "전체", grade: null },
    ...grades.map((g) => ({ label: g, grade: g })),
  ];
  return (
    // 모바일은 한 줄 가로 스크롤(본문 여백까지 끝까지 밀어 잘린 느낌을 줄임), sm 이상은 줄바꿈
    <div
      role="group"
      aria-label="등급 필터"
      className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {options.map(({ label, grade }) => {
        const isSelected = value === grade;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(grade)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              isSelected ? "bg-ink text-white" : "bg-white text-sub shadow-[0_0_0_1px_var(--color-line)] hover:text-ink"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
