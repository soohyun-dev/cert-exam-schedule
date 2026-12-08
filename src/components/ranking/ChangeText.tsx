import { changeRate } from "@/lib/stats/format";

/** 전년 대비 ▲12.3% / ▼4.1% */
export function ChangeText({ current, previous }: { current: number; previous: number | null }) {
  const rate = changeRate(current, previous);
  if (rate === null) return null;
  const isUp = rate >= 0;
  return (
    <span className={`text-xs font-medium ${isUp ? "text-rose-600" : "text-sky-700"}`}>
      <span className="sr-only">전년 대비 </span>
      {isUp ? "▲" : "▼"}
      {Math.abs(rate * 100).toFixed(1)}%
    </span>
  );
}
