import { renderLogoIcon } from "@/lib/brand/iconImage";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return renderLogoIcon(size.width);
}
