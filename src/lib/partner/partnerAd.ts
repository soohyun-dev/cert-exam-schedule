import type { IsoDate } from "../data/types";
import { toSeoulDate } from "../schedule/date";

export type PartnerAd = {
  /** 링크로 거는 이름. 문구 뒤에 붙는다 */
  name: string;
  /** 저쪽에서 받은 문구 (이름 앞부분) */
  text: string;
  url: string;
  /** 이날(서울 기준)까지 보이고, 다음 날 빌드부터 빠진다 */
  until: IsoDate;
};

/** 성적 계산기(gradecal.kr) 상호 소개. 저쪽 게재 기간(2026-12-30 ~ 2027-03-30)과 같게 둔다 */
export const PARTNER_AD: PartnerAd = {
  name: "성적 계산기",
  text: "자격증 준비하면서 이번 학기 학점도 챙겨 보세요. 과목별 성적을 넣으면 평점평균이 바로 나오는",
  url: "https://gradecal.kr/gpa/",
  until: "2027-03-30",
};

/** 지금 보여 줄 소개 광고. 기간이 지났으면 없음 */
export function activePartnerAd(now: Date, ad: PartnerAd = PARTNER_AD): PartnerAd | undefined {
  return toSeoulDate(now) <= ad.until ? ad : undefined;
}
