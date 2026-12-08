import type { IsoDate, Period } from "@/lib/data/types";
import { formatShortDate } from "@/lib/schedule/date";

const Empty = () => <span className="text-zinc-400">-</span>;

export function DateText({ date }: { date: IsoDate | null }) {
  return date ? <>{formatShortDate(date)}</> : <Empty />;
}

export function PeriodText({ period }: { period: Period | null }) {
  if (!period) return <Empty />;
  if (period.start === period.end) return <DateText date={period.start} />;
  return (
    <>
      {formatShortDate(period.start)}
      <span className="text-zinc-400"> ~ </span>
      {formatShortDate(period.end)}
    </>
  );
}
