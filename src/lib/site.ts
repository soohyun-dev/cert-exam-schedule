const LOCAL_SITE_URL = "http://localhost:3000";

/**
 * 사이트 절대 주소. 직접 지정(NEXT_PUBLIC_SITE_URL)이 먼저이고,
 * 없으면 Vercel이 빌드 때 넣어 주는 운영 도메인(VERCEL_PROJECT_PRODUCTION_URL, 프로토콜 없음)을 쓴다.
 */
function resolveSiteUrl(): string {
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.NEXT_PUBLIC_SITE_URL || (vercelDomain ? `https://${vercelDomain}` : LOCAL_SITE_URL);
  return url.replace(/\/$/, "");
}

export const SITE = {
  name: "자격증 시험일정",
  description: "기능사·산업기사·기사·기술사 국가기술자격 시험일정(원서접수, 필기, 실기, 합격발표)을 종목별로 한눈에.",
  url: resolveSiteUrl(),
  qnetUrl: "https://www.q-net.or.kr",
  /** 광고 자리 표시 여부. 광고를 붙이기 전까지 끈다 (소개 페이지 개인정보 안내도 함께 고칠 것) */
  isAdsEnabled: process.env.NEXT_PUBLIC_ADS_ENABLED === "true",
};
