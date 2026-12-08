import { GRADES, type Grade } from "@/lib/data/types";

interface GradeFilterProps {
  value: Grade | null;
  onChange: (grade: Grade | null) => void;
}

const OPTIONS: { label: string; grade: Grade | null }[] = [{ label: "전체", grade: null }, ...GRADES.map((g) => ({ label: g, grade: g }))];

export function GradeFilter({ value, onChange }: GradeFilterProps) {
  return (
    <div role="group" aria-label="등급 필터" className="flex flex-wrap gap-2">
      {OPTIONS.map(({ label, grade }) => {
        const isSelected = value === grade;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(grade)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              isSelected
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
