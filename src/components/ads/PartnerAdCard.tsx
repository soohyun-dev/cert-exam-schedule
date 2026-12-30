import { activePartnerAd } from "@/lib/partner/partnerAd";

/**
 * 화면 맨 아래 상호 소개 광고 카드. 광고 링크라 rel="sponsored"를 단다.
 * 맨 아래라 이미지는 지연 로딩(스크롤해서 닿을 때만 받음). 모든 페이지에 붙으니 마크업은 짧게 둔다 (종목 페이지 무게 상한).
 */
export function PartnerAdCard() {
  const ad = activePartnerAd(new Date());
  if (!ad) return null;
  const link = { href: ad.url, target: "_blank", rel: "sponsored noopener" };
  return (
    <aside aria-label="광고" className="mx-auto max-w-2xl overflow-hidden rounded-card bg-white text-left text-sm leading-relaxed text-sub">
      <a {...link} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화를 쓰지 않는다 */}
        <img src={ad.banner.src} alt={ad.banner.alt} width={1200} height={400} loading="lazy" decoding="async" className="h-auto w-full" />
      </a>
      <div className="space-y-2 p-5">
        <p className="flex items-center gap-2 text-ink">
          {/* eslint-disable-next-line @next/next/no-img-element -- 위와 같음 */}
          <img src={ad.icon} alt="" width={24} height={24} loading="lazy" className="rounded-md" />
          <b>{ad.name}</b>
          <span className="rounded bg-line px-1.5 text-[11px] font-semibold text-sub">광고</span>
        </p>
        <p className="text-ink">
          {ad.text}{" "}
          <a {...link} className="font-semibold text-brand-strong hover:underline">
            {ad.name}
          </a>
        </p>
        {ad.intro.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </aside>
  );
}
