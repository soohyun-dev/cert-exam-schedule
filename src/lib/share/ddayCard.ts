/*
 * "전기기사 · 필기시험 D-30" 공유 카드 이미지. 브라우저 캔버스로 그려 서버를 거치지 않는다.
 * 인스타 스토리·카톡에서 잘리지 않게 4:5 세로 비율. 색은 사이트 디자인 토큰(CSS 변수)을 읽어 쓴다.
 */
import { canvasToPng, CARD_FONT, CARD_HEIGHT, CARD_WIDTH, createCardCanvas, fittingFontSize } from "./canvas";

const PADDING = 96;
const NAME_MAX_SIZE = 112;
const NAME_MIN_SIZE = 64;
const DDAY_SIZE = 260;
/** 종목명 글자 아랫선 (위 여백은 바깥 여백보다 넉넉하게) */
const NAME_BASELINE = 340;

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

export async function drawDdayCard(content: DdayCardContent): Promise<Blob> {
  const { canvas, context, palette } = await createCardCanvas();
  const maxWidth = CARD_WIDTH - PADDING * 2;
  const font = (size: number, weight = 700) => `${weight} ${size}px ${CARD_FONT}`;

  const background = context.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  background.addColorStop(0, palette.brandSoft);
  background.addColorStop(1, "#ffffff");
  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.textBaseline = "alphabetic";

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
  context.fillText(content.qualificationName, PADDING, NAME_BASELINE, maxWidth);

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

  return canvasToPng(canvas);
}
