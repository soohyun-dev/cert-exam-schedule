/*
 * "나의 자격증" 공유 카드. 브라우저 캔버스로 그려 서버를 거치지 않는다(기록은 이 브라우저에만 있음).
 */
import { canvasToPng, CARD_FONT, CARD_HEIGHT, CARD_WIDTH, createCardCanvas, fittingFontSize } from "../share/canvas";
import type { Certificate } from "./certificates";

const PADDING = 96;
/** 카드에 다 못 넣으면 "외 N개" */
const MAX_ROWS = 6;
const ROW_HEIGHT = 112;
const LIST_TOP = 540;

export interface CertificateCardContent {
  certificates: Certificate[];
  siteName: string;
  siteLabel: string;
}

export async function drawCertificateCard({ certificates, siteName, siteLabel }: CertificateCardContent): Promise<Blob> {
  const { canvas, context, palette } = await createCardCanvas();
  const maxWidth = CARD_WIDTH - PADDING * 2;
  const font = (size: number, weight = 700) => `${weight} ${size}px ${CARD_FONT}`;

  const background = context.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  background.addColorStop(0, palette.brandSoft);
  background.addColorStop(1, "#ffffff");
  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  context.fillStyle = palette.brandStrong;
  context.font = font(44);
  context.fillText("나의 자격증", PADDING, 220);
  context.fillStyle = palette.ink;
  context.font = font(140, 800);
  context.fillText(`${certificates.length}개`, PADDING - 6, 370);

  const shown = certificates.slice(0, MAX_ROWS);
  shown.forEach((certificate, index) => {
    const baseline = LIST_TOP + index * ROW_HEIGHT;
    context.fillStyle = palette.sub;
    context.font = font(36, 600);
    const yearText = `${certificate.year}`;
    const yearWidth = context.measureText(yearText).width;
    context.fillText(yearText, CARD_WIDTH - PADDING - yearWidth, baseline);
    context.fillStyle = palette.ink;
    const nameWidth = maxWidth - yearWidth - 40;
    const size = fittingFontSize(
      (candidate) => {
        context.font = font(candidate, 700);
        return context.measureText(certificate.name).width;
      },
      nameWidth,
      60,
      36,
    );
    context.font = font(size, 700);
    context.fillText(certificate.name, PADDING, baseline, nameWidth);
  });
  if (certificates.length > MAX_ROWS) {
    context.fillStyle = palette.sub;
    context.font = font(40, 600);
    context.fillText(`외 ${certificates.length - MAX_ROWS}개`, PADDING, LIST_TOP + MAX_ROWS * ROW_HEIGHT);
  }

  context.fillStyle = palette.ink;
  context.font = font(44);
  context.fillText(siteName, PADDING, CARD_HEIGHT - PADDING);
  context.fillStyle = palette.sub;
  context.font = font(36, 500);
  const siteWidth = context.measureText(siteLabel).width;
  context.fillText(siteLabel, CARD_WIDTH - PADDING - siteWidth, CARD_HEIGHT - PADDING);

  return canvasToPng(canvas);
}
