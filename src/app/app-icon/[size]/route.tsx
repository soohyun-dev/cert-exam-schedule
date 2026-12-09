import { renderLogoIcon } from "@/lib/brand/iconImage";

// 홈 화면 추가(PWA)용 아이콘. 빌드 때 정해진 크기만 만든다.
const APP_ICON_SIZES = ["192", "512"] as const;
export const dynamicParams = false;

export function generateStaticParams() {
  return APP_ICON_SIZES.map((size) => ({ size }));
}

export async function GET(_request: Request, { params }: RouteContext<"/app-icon/[size]">) {
  return renderLogoIcon(Number((await params).size));
}
