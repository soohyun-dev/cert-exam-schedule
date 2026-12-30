import type { IsoDate } from "../data/types";
import { toSeoulDate } from "../schedule/date";

export type PartnerAd = {
  name: string;
  /** 저쪽에서 받은 첫 문구 (이름 앞부분, 이름은 링크로 뒤에 붙는다) */
  text: string;
  /** 저쪽에서 받은 소개 글 (문단마다 하나) */
  intro: string[];
  url: string;
  /** public/ 아래 직접 둔 이미지 (외부 이미지를 불러오지 않는다) */
  banner: { src: string; alt: string };
  icon: string;
  /** 이날(서울 기준)까지 보이고, 다음 날 빌드부터 빠진다 */
  until: IsoDate;
};

/** 성적 계산기(gradecal.kr) 상호 소개. 저쪽 게재 기간(2026-12-30 ~ 2027-03-30)과 같게 둔다 */
export const PARTNER_AD: PartnerAd = {
  name: "성적 계산기",
  text: "자격증 준비하면서 이번 학기 학점도 챙겨 보세요. 과목별 성적을 넣으면 평점평균이 바로 나오는",
  intro: [
    "성적 계산기는 학교 성적 계산을 한곳에 모은 무료 사이트예요. 과목별 학점과 성적을 넣으면 평점평균이 바로 나오고, 목표 점수까지 남은 시험에서 몇 점이 필요한지도 알려 줘요. 가입이나 설치 없이 휴대폰과 컴퓨터에서 바로 써요.",
    "자격증을 준비하면서 이번 학기 학점도 같이 챙기는 대학생께 잘 맞아요.",
  ],
  url: "https://gradecal.kr/gpa/",
  banner: { src: "/partner/gradecal-banner.webp", alt: "성적계산기 — 성적 계산, 이거면 끝. 수행, 지필, 내신, 학점, 수능 최저까지 한곳에서" },
  icon: "/partner/gradecal-icon.png",
  until: "2027-03-30",
};

/** 지금 보여 줄 소개 광고. 기간이 지났으면 없음 */
export function activePartnerAd(now: Date, ad: PartnerAd = PARTNER_AD): PartnerAd | undefined {
  return toSeoulDate(now) <= ad.until ? ad : undefined;
}
