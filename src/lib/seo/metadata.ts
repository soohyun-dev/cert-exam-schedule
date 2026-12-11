import type { Metadata } from "next";
import { SITE } from "../site";

/** 루트 app/opengraph-image가 빌드 때 그리는 사이트 공유 이미지 */
const SITE_OG_IMAGE = "/opengraph-image";

interface PageMetadataInput {
  /** 사이트 이름을 붙이지 않은 페이지 제목 */
  title: string;
  description: string;
  /** '/'로 시작하는 경로 */
  path: string;
  /** 경로에 opengraph-image 파일이 있으면 true */
  hasOwnImage?: boolean;
}

/**
 * 페이지 메타데이터 + 같은 내용의 Open Graph·트위터 카드.
 * Next는 openGraph를 하위 페이지에서 통째로 덮어쓰므로 페이지마다 이 함수로 만든다.
 * 이미지는 사이트 공유 이미지를 기본으로 넣는다(빠지면 큰 카드인데 그림 없는 미리보기가 됨).
 * 자기 opengraph-image 파일이 있는 경로(종목·연도 일정)는 hasOwnImage로 빼야 한다: 설정값이 파일보다 앞서 덮어쓴다(빌드로 확인 2026-12-11).
 */
export function pageMetadata({ title, description, path, hasOwnImage = false }: PageMetadataInput): Metadata {
  const images = hasOwnImage ? {} : { images: [SITE_OG_IMAGE] };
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
      ...images,
    },
    twitter: { card: "summary_large_image", title, description, ...images },
  };
}
