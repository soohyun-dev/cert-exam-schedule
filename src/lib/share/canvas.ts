/* 브라우저 캔버스로 그리는 공유 카드의 공통 부분 (4:5 세로, 사이트 색 토큰) */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const CARD_FONT = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

export interface Palette {
  ink: string;
  sub: string;
  brand: string;
  brandStrong: string;
  brandSoft: string;
}

export function paletteOf(element: Element): Palette {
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

/** 글꼴을 기다린 뒤 카드 크기 캔버스와 2D 컨텍스트 */
export async function createCardCanvas(): Promise<{ canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; palette: Palette }> {
  await document.fonts.ready;
  const canvas = Object.assign(document.createElement("canvas"), { width: CARD_WIDTH, height: CARD_HEIGHT });
  const context = canvas.getContext("2d");
  if (!context) throw new Error("캔버스를 쓸 수 없습니다");
  return { canvas, context, palette: paletteOf(document.documentElement) };
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("이미지를 만들지 못했습니다"))), "image/png"));
}
