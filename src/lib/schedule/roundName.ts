/*
 * 회차 이름. 공단 API는 필기 없이 실기만 치르는 회차를 시행회차 0("제0회")으로 준다.
 * "제0회"는 수험생에게 헷갈려 화면·캘린더에는 "실기 단독 회차"로 보여 준다(사용자 결정 2026-12-11).
 */
export const PRACTICAL_ONLY_ROUND = 0;
const PRACTICAL_ONLY_NAME = "실기 단독 회차";

/** 예: "제1회", "실기 단독 회차" */
export function roundNameOf(round: number): string {
  return round === PRACTICAL_ONLY_ROUND ? PRACTICAL_ONLY_NAME : `제${round}회`;
}

/** 예: "2026년 제1회", "2026년 실기 단독 회차" */
export function roundTitleOf(year: number | string, round: number | string): string {
  return `${year}년 ${roundNameOf(Number(round))}`;
}
