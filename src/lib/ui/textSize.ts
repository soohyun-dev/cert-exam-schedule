/*
 * 큰 글씨 보기: 본문(main)만 확대한다(globals.css의 html[data-text-size="large"] main).
 * 글자 크기 상당수가 px 값이라 루트 글꼴 크기만으로는 커지지 않아 zoom을 쓴다.
 * 첫 화면이 그려지기 전에 layout의 인라인 스크립트가 저장값을 적용해 깜빡이지 않는다.
 */
export const TEXT_SIZE_KEY = "cert-exam-schedule:text-size:v1";
export const LARGE = "large";

/** <head>에 넣는 한 줄 스크립트 (React보다 먼저 실행) */
export const applyTextSizeScript = `try{if(localStorage.getItem("${TEXT_SIZE_KEY}")==="${LARGE}")document.documentElement.dataset.textSize="${LARGE}"}catch(e){}`;
