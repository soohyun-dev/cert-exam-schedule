/*
 * "나는 전기기사 필기시험 D-30" 공유 카드 이미지. 브라우저 캔버스로 그려 서버를 거치지 않는다.
 * 인스타 스토리·카톡에서 잘리지 않게 4:5 세로 비율. 색은 사이트 디자인 토큰(CSS 변수)을 읽어 쓴다.
 */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
const PADDING = 96;
const FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const NAME_MAX_SIZE = 112;
const NAME_MIN_SIZE = 64;
const DDAY_SIZE = 260;

export interface DdayCardContent {
  qualificationName: string;
  /** 예: "필기 원서접수 시작" */
  label: string;
  /** 예: "D-30", "D-DAY" */
  dday: string;
  /** 예: "2027년 제1회 · 1.12(월)" */
  detail: string;
  /** 카드 아래 주소. 예: "exammoa.kr" */
  siteLabel: string;
  siteName: string;
}

interface Palette {
  ink: string;
  sub: string;
  brand: string;
  brandStrong: string;
  brandSoft: string;
}

function paletteOf(element: Element): Palette {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
  return { ink: token("ink"), sub: token("sub"), brand: token("brand"), brandStrong: token("brand-strong"), brandSoft: token("brand-soft") };
}

/** 한 줄에 들어가는 가장 큰 글자 크기 */
export function fittingFontSize(measure: (size: number) => number, maxWidth: number, maxSize: number, minSize: number): number {
  for (let size = maxSize; size > minSize; size -= 4) {
    if (measure(size) <= maxWidth) return size;
  }
  return minSize;
}

export async function drawDdayCard(content: DdayCardContent): Promise<Blob> {
  await document.fonts.ready;
  const palette = paletteOf(document.documentElement);
  const canvas = Object.assign(document.createElement("canvas"), { width: CARD_WIDTH, height: CARD_HEIGHT });
  const context = canvas.getContext("2d");
  if (!context) throw new Error("캔버스를 쓸 수 없습니다");
  const maxWidth = CARD_WIDTH - PADDING * 2;
  const font = (size: number, weight = 700) => `${weight} ${size}px ${FONT}`;

  const background = context.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  background.addColorStop(0, palette.brandSoft);
  background.addColorStop(1, "#ffffff");
  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.textBaseline = "alphabetic";

  context.fillStyle = palette.brandStrong;
  context.font = font(48);
  context.fillText("나는", PADDING, 260);

  context.fillStyle = palette.ink;
  const nameSize = fittingFontSize(
    (size) => {
      context.font = font(size, 800);
      return context.measureText(content.qualificationName).width;
    },
    maxWidth,
    NAME_MAX_SIZE,
    NAME_MIN_SIZE,
  );
  context.font = font(nameSize, 800);
  context.fillText(content.qualificationName, PADDING, 260 + nameSize + 24, maxWidth);

  context.fillStyle = palette.sub;
  context.font = font(56);
  context.fillText(content.label, PADDING, 560, maxWidth);

  context.fillStyle = palette.brand;
  context.font = font(DDAY_SIZE, 800);
  context.fillText(content.dday, PADDING - 8, 560 + DDAY_SIZE, maxWidth + 16);

  context.fillStyle = palette.sub;
  context.font = font(44, 500);
  context.fillText(content.detail, PADDING, 960, maxWidth);

  context.fillStyle = palette.ink;
  context.font = font(44);
  context.fillText(content.siteName, PADDING, CARD_HEIGHT - PADDING);
  context.fillStyle = palette.sub;
  context.font = font(36, 500);
  const siteWidth = context.measureText(content.siteLabel).width;
  context.fillText(content.siteLabel, CARD_WIDTH - PADDING - siteWidth, CARD_HEIGHT - PADDING);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("이미지를 만들지 못했습니다"))), "image/png"));
}
