import { LOGO_DATA_URI } from "@/lib/brand/logo";
import { SITE } from "@/lib/site";

/** 헤더 로고: 마크 + 사이트 이름. 마크는 data URI라 추가 요청이 없다 */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- 인라인 SVG 데이터라 next/image 최적화가 필요 없다 */}
      <img src={LOGO_DATA_URI} alt="" width={28} height={28} className="h-7 w-7" />
      <span className="text-base font-extrabold tracking-tight text-zinc-900">{SITE.name}</span>
    </span>
  );
}
