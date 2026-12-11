/*
 * 종목 페이지 섹션 이동 칩의 목적지. 섹션 컴포넌트가 이 id를 달고, 페이지가 있는 섹션만 골라 칩으로 보여 준다.
 * 이름이 검색엔진에 보이는 주소(#stats 등)가 되므로 바꾸지 말 것.
 */
export const EXAM_SECTION_IDS = {
  schedule: "schedule",
  examInfo: "exam-info",
  planner: "planner",
  stats: "stats",
  disqualifications: "disqualifications",
  faq: "faq",
} as const;

export interface ExamSectionLink {
  id: string;
  label: string;
  /** 넓은 화면에서 옆 열에 늘 붙어 보이는 섹션: 그 화면에선 칩을 숨긴다 */
  isPinnedOnWide?: boolean;
}

/** 위에 붙는 상단 바(모바일 56px)와 칩 줄(약 52px)에 가리지 않게 섹션 위에 남길 여백 (Tailwind scroll-mt-32 = 128px) */
export const SECTION_SCROLL_MARGIN = "scroll-mt-32 lg:scroll-mt-20";
