import { packIco } from "@/lib/brand/ico";
import { renderLogoIcon } from "@/lib/brand/iconImage";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

/**
 * 검색엔진·브라우저가 기본으로 찾는 /favicon.ico (없으면 404였음, 네이버 등 사이트 아이콘 표시용).
 * 로고 마크를 /icon과 같은 렌더러로 그려 담아 로고가 바뀌면 같이 바뀐다.
 */
const FAVICON_SIZES = [16, 32, 48];

export async function GET() {
  const images = await Promise.all(
    FAVICON_SIZES.map(async (size) => ({ size, png: new Uint8Array(await renderLogoIcon(size).arrayBuffer()) })),
  );
  return new Response(packIco(images), { headers: { "Content-Type": "image/x-icon" } });
}
