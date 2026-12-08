/**
 * 로고 마크(달력 + 체크) 원본. 헤더, 파비콘, 애플 아이콘, OG 이미지가 모두 이 SVG 하나를 쓴다.
 * 색: 민트 그라데이션(#34d399 → #059669) 위 흰 달력, 상단 띠 #d1fae5, 체크 #059669
 */
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#059669"/></linearGradient></defs>
<rect width="64" height="64" rx="16" fill="url(#g)"/>
<rect x="13" y="17" width="38" height="34" rx="7" fill="#fff"/>
<path d="M13 24a7 7 0 0 1 7-7h24a7 7 0 0 1 7 7v3H13z" fill="#d1fae5"/>
<rect x="21" y="11" width="5" height="11" rx="2.5" fill="#fff"/>
<rect x="38" y="11" width="5" height="11" rx="2.5" fill="#fff"/>
<path d="M23 38.5l6 6 12-12" fill="none" stroke="#059669" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const LOGO_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(LOGO_SVG).toString("base64")}`;

export const BRAND_COLOR = "#059669";
