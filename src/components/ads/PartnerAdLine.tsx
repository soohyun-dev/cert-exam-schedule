import { activePartnerAd } from "@/lib/partner/partnerAd";

/**
 * 화면 맨 아래 한 줄짜리 상호 소개 광고. 광고 링크라 rel="sponsored"를 단다.
 * 모든 페이지에 붙으니 마크업을 짧게 둔다 (종목 페이지 무게 상한).
 */
export function PartnerAdLine() {
  const ad = activePartnerAd(new Date());
  if (!ad) return null;
  return (
    <p>
      광고 · {ad.text}{" "}
      <a href={ad.url} target="_blank" rel="sponsored noopener" className="font-semibold text-ink hover:underline">
        {ad.name}
      </a>
    </p>
  );
}
