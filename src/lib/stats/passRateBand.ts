import { sortRanking, type RankingEntry } from "./ranking";

/*
 * 난이도 대신 쓰는 "합격률 낮음·보통·높음". 작년 최종(실기) 합격률로 합격률 순위 대상 종목을 3등분한다.
 * "어렵다"는 판단 대신 합격률이라는 사실로 말한다(합격률 순위와 같은 대상·기준).
 */
export type PassRateBand = "low" | "mid" | "high";

export const PASS_RATE_BAND_LABEL: Record<PassRateBand, string> = {
  low: "합격률 낮음",
  mid: "합격률 보통",
  high: "합격률 높음",
};

const BANDS: PassRateBand[] = ["low", "mid", "high"];

/** 종목별 합격률 구간. 합격률 순위 대상이 아닌 종목(응시자가 적거나 국가전문자격)은 없음 */
export function passRateBandsOf(entries: RankingEntry[]): Map<string, PassRateBand> {
  const ordered = sortRanking(entries, "passRateLow");
  return new Map(ordered.map((entry, index) => [entry.jmCd, BANDS[Math.floor((index * BANDS.length) / ordered.length)]]));
}

/** 구간 설명 (마우스를 올리거나 화면 읽기 프로그램용) */
export function passRateBandNote(year: number): string {
  return `${year}년 최종 합격률 기준, 합격률 순위 대상 종목을 3등분`;
}
