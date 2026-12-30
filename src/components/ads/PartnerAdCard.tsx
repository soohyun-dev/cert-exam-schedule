import { activePartnerAd } from "@/lib/partner/partnerAd";

/**
 * 화면 맨 아래 상호 소개 광고. 데스크톱은 본문 너비를 다 쓰는 가로 띠(왼쪽 배너, 오른쪽 문구), 모바일은 배너 아래에 문구·주소.
 * 광고 링크라 rel="sponsored"를 달고, 맨 아래라 이미지는 지연 로딩. 모든 페이지에 붙으니 마크업은 짧게 (종목 페이지 무게 상한).
 */
export function PartnerAdCard() {
  const ad = activePartnerAd(new Date());
  if (!ad) return null;
  const link = { href: ad.url, target: "_blank", rel: "sponsored noopener" };
  return (
    <aside aria-label="광고" className="flex flex-col gap-3 overflow-hidden rounded-2xl bg-white p-2 pb-4 text-left sm:flex-row sm:items-center sm:gap-4 sm:pb-2 sm:pr-4 text-xs leading-relaxed text-sub">
      {/* 모바일은 배너를 위에 꽉 차게, 데스크톱은 왼쪽에 작게 */}
      <a {...link} className="shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 next/image 최적화를 쓰지 않는다 */}
        <img src={ad.banner.src} alt={ad.banner.alt} width={1200} height={400} loading="lazy" decoding="async" className="h-auto w-full rounded-xl sm:h-20 sm:w-auto" />
      </a>
      <div className="min-w-0 px-2 sm:px-0">
        <p className="text-ink">
          <span className="mr-1 rounded bg-line px-1 text-[10px] font-semibold text-sub">광고</span>
          {ad.text}{" "}
          <a {...link} className="font-semibold text-brand-strong hover:underline">
            {ad.name}
          </a>
        </p>
        <p className="max-sm:hidden">{ad.intro.join(" ")}</p>
        <a {...link} className="text-brand-strong hover:underline sm:hidden">
          {ad.url}
        </a>
      </div>
    </aside>
  );
}
