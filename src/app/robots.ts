import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// 정적 내보내기(output: "export")에서 빌드 때 파일로 만든다
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    // 캘린더 피드(/api/ics)는 검색 결과에 나올 필요가 없다
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
