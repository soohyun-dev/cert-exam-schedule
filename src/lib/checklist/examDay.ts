/*
 * 시험 전날 확인할 것: 국가기술자격 공통 규정만 (종목별 준비물은 공식 안내가 있을 때만 넣기로 함).
 * 근거: 한국산업인력공단 「2024년도 국가기술자격 검정 시행계획」 공고의 "신분증, 공학용계산기 등 관련 규정 안내"와 시험시간 표.
 */
export const EXAM_DAY_BASIS = "한국산업인력공단 국가기술자격 검정 시행계획 공고(2024)";

/** 시험 며칠 전부터 종목 페이지 다음 일정 카드에 체크리스트를 잇는지 */
export const CHECKLIST_LEAD_DAYS = 7;

export interface ChecklistItem {
  id: string;
  title: string;
  detail: string;
}

export const EXAM_DAY_CHECKLIST: ChecklistItem[] = [
  { id: "id-card", title: "공단 인정 신분증", detail: "신분증이 없으면 그 시험은 정지(퇴실)·무효 처리돼요." },
  { id: "calculator", title: "허용된 공학용계산기", detail: "기능장·기사·산업기사·기능사는 허용군 기종만 쓸 수 있어요(큐넷에서 확인). 기술사는 허용군 밖 계산기면 직접 초기화하고 감독위원 확인을 받아야 해요." },
  { id: "black-pen", title: "검은색 필기구 (주관식 답안)", detail: "연필·색깔 펜·지워지는 볼펜은 쓸 수 없어요. 고칠 때는 수정테이프를 쓸 수 있어요." },
  { id: "arrival", title: "입실 시간", detail: "지필·필답형은 시험 시작 30분 전, CBT 필기는 20분 전까지 시험실에 들어가야 해요." },
  { id: "location", title: "시험장 위치", detail: "작업형 실기는 시설 사정으로 다른 지역 시험장일 수 있어요. 접수한 시험장 위치를 미리 확인하세요." },
];

export const isChecklistDue = (days: number) => days >= 0 && days <= CHECKLIST_LEAD_DAYS;
