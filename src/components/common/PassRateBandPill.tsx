import { PASS_RATE_BAND_LABEL, type PassRateBand } from "@/lib/stats/passRateBand";

/** 색만으로 구분하지 않게 글자(합격률 낮음·보통·높음)를 항상 함께 */
const STYLE: Record<PassRateBand, string> = {
  low: "bg-bad-soft text-bad",
  mid: "bg-canvas text-sub",
  high: "bg-brand-soft text-brand-strong",
};

export function PassRateBandPill({ band, note }: { band: PassRateBand; note?: string }) {
  return (
    <span title={note} className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STYLE[band]}`}>
      {PASS_RATE_BAND_LABEL[band]}
    </span>
  );
}
