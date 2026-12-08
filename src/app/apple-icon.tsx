import { renderLogoIcon } from "@/lib/brand/iconImage";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderLogoIcon(size.width);
}
