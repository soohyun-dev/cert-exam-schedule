import { ImageResponse } from "next/og";
import { LOGO_DATA_URI } from "./logo";

/** 로고 마크를 정사각 PNG로 (파비콘·애플 아이콘) */
export function renderLogoIcon(size: number): ImageResponse {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse(satori)는 img만 그린다
    <img src={LOGO_DATA_URI} alt="" width={size} height={size} />,
    { width: size, height: size },
  );
}
