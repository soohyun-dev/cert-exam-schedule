const LOCAL_SITE_URL = "http://localhost:3000";

/** 사이트 절대 주소. 배포 워크플로가 저장소 Variables SITE_URL을 NEXT_PUBLIC_SITE_URL로 넣고, 없으면(로컬) localhost */
function resolveSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || LOCAL_SITE_URL).replace(/\/$/, "");
}

export const SITE = {
  name: "시험모아",
  /**
   * 검색엔진에 알려 주는 다른 이름. 사람들이 실제로 치는 말("자격증 시험일정")이라
   * 브랜드 이름에 없는 핵심 검색어를 사이트 이름 정보로 보완한다.
   */
  alternateName: "자격증 시험일정",
  description: "기능사·기사·기술사 국가기술자격과 세무사·공인노무사 등 국가전문자격 시험일정(원서접수, 시험일, 합격발표)을 종목별로 한눈에.",
  url: resolveSiteUrl(),
  qnetUrl: "https://www.q-net.or.kr",
  /** 큐넷 기술자격 환불안내. 환불 비율·기한은 원문 표가 깨져 있어 옮기지 않고 링크만 둠(사용자 결정 2026-12-11) */
  qnetRefundUrl: "https://www.q-net.or.kr/crf022.do?id=crf02201&gSite=Q&gId=",
  /** 사이트 관련 문의. Cloudflare Email Routing(무료)이 운영자 메일함으로 넘겨 준다 — 개인 주소를 공개하지 않기 위함 */
  contactEmail: "contact@exammoa.kr",
  /**
   * 카카오톡 공유용 JavaScript 키. 브라우저에 공개되는 용도의 키이고, 카카오 개발자 콘솔에 등록한 도메인에서만 동작한다.
   * (공공데이터포털 인증키 같은 비밀 키와 다름)
   */
  kakaoJsKey: "c2cc60479c66fc63d65a4c5c880715db",
  /** 광고 자리 표시 여부. 광고를 붙이기 전까지 끈다 (소개 페이지 개인정보 안내도 함께 고칠 것) */
  isAdsEnabled: process.env.NEXT_PUBLIC_ADS_ENABLED === "true",
};
