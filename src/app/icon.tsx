import { renderLogoIcon } from "@/lib/brand/iconImage";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return renderLogoIcon(size.width);
}
