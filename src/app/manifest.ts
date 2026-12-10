import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

/**
 * 홈 화면에 추가하면 앱처럼 열리도록. 오프라인에서는 서비스 워커(public/sw.js)가 홈과 내 종목만 저장본으로 보여 준다
 * (일정은 항상 최신이어야 해서 온라인이면 늘 네트워크 먼저). 시작 주소의 ref=pwa로 설치형 접속을 센다.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    lang: "ko",
    id: "/",
    start_url: "/?ref=pwa",
    display: "standalone",
    background_color: "#f2f5f3",
    theme_color: "#ffffff",
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
