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
                ? "bg-ink text-white"
                : "border border-line hover:bg-canvas"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
