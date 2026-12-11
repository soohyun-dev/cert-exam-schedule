/*
 * 원서접수 전에 챙길 것. 큐넷 접수 절차에 늘 필요한 것만 적고, 규격·수수료처럼 회차·종목마다 다른 내용은 큐넷 안내로 넘긴다.
 */
export interface PrepareItem {
  title: string;
  detail: string;
  href?: string;
  linkLabel?: string;
}

export const REGISTRATION_PREPARE_ITEMS: PrepareItem[] = [
  { title: "큐넷 로그인 확인", detail: "원서접수는 큐넷 회원으로 합니다. 비밀번호를 잊었다면 접수 전날까지 미리 찾아 두세요." },
  { title: "사진 등록 확인", detail: "접수할 때 사진이 필요합니다. 큐넷에 등록된 사진이 있는지 확인하고, 규격은 큐넷 안내를 따르세요." },
  { title: "응시 수수료 결제 수단", detail: "접수 마지막 단계에서 결제합니다. 수수료는 종목·등급마다 달라 큐넷 접수 화면에서 확인하세요." },
  { title: "시험장 후보 두세 곳", detail: "가까운 시험장은 접수 첫날 빨리 찰 수 있어, 다음 후보를 미리 정해 두면 덜 급합니다.", href: "/exam-sites", linkLabel: "지역별 시험장 보기" },
  { title: "응시자격 (산업기사 이상)", detail: "산업기사·기사·기능장·기술사는 응시자격이 필요합니다.", href: "/tools/eligibility", linkLabel: "응시자격 자가진단" },
];
