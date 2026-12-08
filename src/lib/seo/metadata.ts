import type { Metadata } from "next";
import { SITE } from "../site";

interface PageMetadataInput {
  /** 사이트 이름을 붙이지 않은 페이지 제목 */
  title: string;
  description: string;
  /** '/'로 시작하는 경로 */
  path: string;
}

/**
 * 페이지 메타데이터 + 같은 내용의 Open Graph·트위터 카드.
 * Next는 openGraph를 하위 페이지에서 통째로 덮어쓰므로 페이지마다 이 함수로 만든다.
 */
export function pageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: SITE.name,
      title,
      description,
      url: path,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
