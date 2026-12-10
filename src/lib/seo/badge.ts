import { SITE } from "../site";
import type { Headline } from "../schedule/headline";

/*
 * 블로그·카페 글에 붙이는 D-day 배지(SVG). 매일 새벽 배포 때 다시 만들어 D-day가 하루 단위로 맞다.
 * 보는 쪽 글꼴을 알 수 없어 글자 폭을 어림하고 textLength로 그 폭에 맞춘다(넘치거나 비지 않게).
 */
const HEIGHT = 24;
const FONT_SIZE = 12;
const PADDING_X = 8;
/** 한글은 글자 크기만큼, 영문·숫자·기호는 그 0.6배쯤 차지한다 */
const WIDE_CHAR_RATIO = 1;
const NARROW_CHAR_RATIO = 0.6;
const BRAND_COLOR = "#047857";
const TEXT_BG_COLOR = "#1f2937";
const FONT_FAMILY = "'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif";

export interface BadgeContent {
  qualificationName: string;
  headline: Headline | null;
}

/** 배지 오른쪽 글. 예: "전기기사 필기 원서접수 시작 D-3" */
export function badgeTextOf({ qualificationName, headline }: BadgeContent): string {
  if (!headline) return `${qualificationName} 다음 일정 공고 전`;
  return `${qualificationName} ${headline.label} ${headline.dday}`;
}

export function estimateTextWidth(text: string): number {
  return [...text].reduce((width, char) => width + FONT_SIZE * (/[ㄱ-힣]/.test(char) ? WIDE_CHAR_RATIO : NARROW_CHAR_RATIO), 0);
}

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function renderBadgeSvg(content: BadgeContent): string {
  const label = SITE.name;
  const message = badgeTextOf(content);
  const labelWidth = Math.round(estimateTextWidth(label)) + PADDING_X * 2;
  const messageWidth = Math.round(estimateTextWidth(message)) + PADDING_X * 2;
  const width = labelWidth + messageWidth;
  const baseline = HEIGHT / 2 + FONT_SIZE * 0.35;
  const textAttributes = `font-family="${FONT_FAMILY}" font-size="${FONT_SIZE}" font-weight="700" fill="#fff" lengthAdjust="spacingAndGlyphs"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${escapeXml(`${label}: ${message}`)}">
<title>${escapeXml(`${label}: ${message}`)}</title>
<clipPath id="r"><rect width="${width}" height="${HEIGHT}" rx="5"/></clipPath>
<g clip-path="url(#r)">
<rect width="${labelWidth}" height="${HEIGHT}" fill="${BRAND_COLOR}"/>
<rect x="${labelWidth}" width="${messageWidth}" height="${HEIGHT}" fill="${TEXT_BG_COLOR}"/>
</g>
<text x="${PADDING_X}" y="${baseline}" textLength="${labelWidth - PADDING_X * 2}" ${textAttributes}>${escapeXml(label)}</text>
<text x="${labelWidth + PADDING_X}" y="${baseline}" textLength="${messageWidth - PADDING_X * 2}" ${textAttributes}>${escapeXml(message)}</text>
</svg>
`;
}

/** 배지 주소 (블로그에 붙이는 이미지) */
export function badgePathOf(slug: string): string {
  return `/badge/${encodeURIComponent(slug)}.svg`;
}

/** 블로그에 붙일 HTML. 누르면 종목 페이지로, ?ref=badge로 유입을 센다 */
export function badgeEmbedHtml(slug: string, qualificationName: string): string {
  const pageUrl = `${SITE.url}/exam/${encodeURIComponent(slug)}?ref=badge`;
  const imageUrl = `${SITE.url}${badgePathOf(slug)}`;
  return `<a href="${pageUrl}"><img src="${imageUrl}" alt="${escapeXml(`${qualificationName} 시험 D-day · ${SITE.name}`)}"></a>`;
}
