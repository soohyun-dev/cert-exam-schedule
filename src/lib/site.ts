export const SITE = {
  name: "자격증 시험일정",
  description: "기능사·산업기사·기사·기술사 국가기술자격 시험일정(원서접수, 필기, 실기, 합격발표)을 종목별로 한눈에.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  qnetUrl: "https://www.q-net.or.kr",
  /** 광고 자리 표시 여부. 광고를 붙이기 전까지 끈다 (소개 페이지 개인정보 안내도 함께 고칠 것) */
  isAdsEnabled: process.env.NEXT_PUBLIC_ADS_ENABLED === "true",
};
