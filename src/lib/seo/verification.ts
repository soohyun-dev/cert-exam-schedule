import type { Metadata } from "next";

/**
 * 검색엔진 소유 확인 메타 태그. 코드는 콘솔에서 받아 빌드 환경변수(저장소 Variables)로 넣는다.
 * 값이 없는 검색엔진은 태그를 만들지 않는다.
 */
export function siteVerification(codes: { google?: string; naver?: string }): Metadata["verification"] | undefined {
  const google = codes.google?.trim();
  const naver = codes.naver?.trim();
  if (!google && !naver) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(naver ? { other: { "naver-site-verification": naver } } : {}),
  };
}
