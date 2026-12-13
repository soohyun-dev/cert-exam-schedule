/** ICO 파일 머리(6바이트) + 그림마다 목록 항목(16바이트). 그림은 PNG를 그대로 담는다(Windows Vista 이후·브라우저·검색엔진이 읽음) */
const HEADER_BYTES = 6;
const ENTRY_BYTES = 16;
const ICON_TYPE = 1;
/** ICO 목록의 가로·세로 칸은 1바이트라 256은 0으로 적는다 */
const MAX_DIRECT_SIZE = 255;

export interface IcoImage {
  size: number;
  png: Uint8Array;
}

/** 여러 크기의 PNG를 favicon.ico 하나로 묶는다 */
export function packIco(images: IcoImage[]): Uint8Array<ArrayBuffer> {
  const total = HEADER_BYTES + images.length * ENTRY_BYTES + images.reduce((sum, image) => sum + image.png.length, 0);
  const bytes = new Uint8Array(total);
  const view = new DataView(bytes.buffer);
  view.setUint16(2, ICON_TYPE, true);
  view.setUint16(4, images.length, true);

  let offset = HEADER_BYTES + images.length * ENTRY_BYTES;
  images.forEach(({ size, png }, index) => {
    const entry = HEADER_BYTES + index * ENTRY_BYTES;
    const side = size > MAX_DIRECT_SIZE ? 0 : size;
    view.setUint8(entry, side);
    view.setUint8(entry + 1, side);
    view.setUint16(entry + 4, 1, true); // 색 평면
    view.setUint16(entry + 6, 32, true); // 픽셀당 비트
    view.setUint32(entry + 8, png.length, true);
    view.setUint32(entry + 12, offset, true);
    bytes.set(png, offset);
    offset += png.length;
  });
  return bytes;
}
