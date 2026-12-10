"use client";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** 회색 바 위에 흰 칩이 놓이는 선택 컨트롤 (정렬 기준·자격 구분 등) */
export function SegmentedControl<T extends string>({ label, options, value, onChange, className = "" }: SegmentedControlProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={`flex gap-1 rounded-2xl bg-line/70 p-1 ${className}`}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-xl px-2 py-2 text-sm font-semibold transition-all ${
              isSelected ? "bg-white text-ink shadow-[0_1px_3px_rgba(16,24,20,0.12)]" : "text-ink/70 hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
