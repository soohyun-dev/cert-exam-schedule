import Link from "@/components/common/Link";
import { TECHNICAL_OPENING_HOUR, type RegistrationOpening } from "@/lib/registration/opening";
import { daysBetween, formatDday, formatShortDate } from "@/lib/schedule/date";
import type { IsoDate } from "@/lib/data/types";

/** 홈 맨 위 한 줄: 7일 안에 열리는 정기 원서접수 → 접수 오픈 준비 페이지 */
export function OpeningStrip({ opening, today }: { opening: RegistrationOpening; today: IsoDate }) {
  const when = `${formatShortDate(opening.start)}${opening.isTechnical ? ` ${TECHNICAL_OPENING_HOUR}시` : ""}`;
  return (
    <Link href="/open" className="press flex animate-rise items-center justify-between gap-3 rounded-card bg-brand-soft px-5 py-4 text-sm">
      <span className="min-w-0">
        <span className="num mr-2 font-extrabold text-brand-strong">{formatDday(daysBetween(today, opening.start))}</span>
        <span className="font-semibold">
          {opening.title} {opening.kind}
        </span>
        <span className="block text-sub">{when} 열림</span>
      </span>
      <span className="shrink-0 font-bold text-brand-strong">준비하기 →</span>
    </Link>
  );
}
