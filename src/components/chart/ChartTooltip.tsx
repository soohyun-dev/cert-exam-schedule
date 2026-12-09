/** 차트 위 말풍선. 값이 먼저(굵게), 이름은 뒤에 */
export interface TooltipRow {
  key: string;
  label: string;
  value: string;
  /** 줄 앞 짧은 선 색 (없으면 생략) */
  color?: string;
}

export function ChartTooltip({
  x,
  title,
  rows,
  chartWidth,
}: {
  x: number;
  title: string;
  rows: TooltipRow[];
  chartWidth: number;
}) {
  // 오른쪽 끝에서 잘리지 않게 왼쪽으로 뒤집는다
  const isFlipped = x > chartWidth - 140;
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 min-w-28 rounded-xl bg-white px-3 py-2 text-xs shadow-[0_8px_24px_rgba(16,24,20,0.14)]"
      style={isFlipped ? { right: chartWidth - x + 10 } : { left: x + 10 }}
    >
      <p className="mb-1 font-semibold text-sub">{title}</p>
      {rows.map((row) => (
        <p key={row.key} className="flex items-center gap-2 whitespace-nowrap">
          {row.color && (
            <span
              className="h-0.5 w-3 rounded-full"
              style={{ background: row.color }}
              aria-hidden
            />
          )}
          <span className="num font-bold text-ink">{row.value}</span>
          <span className="text-sub">{row.label}</span>
        </p>
      ))}
    </div>
  );
}
