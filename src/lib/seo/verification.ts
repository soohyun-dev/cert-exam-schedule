import type { Metadata } from "next";

/**
 * 사이트 소유 확인 메타 태그. 코드는 각 서비스에서 받아 빌드 환경변수(저장소 Variables)로 넣는다.
 * 값이 없는 곳은 태그를 만들지 않는다.
 * - google, naver: 검색엔진 소유 확인
 * - gradecal: 성적 계산기(gradecal.kr) 상호 소개 광고 등록 확인
 */
export function siteVerification(codes: {
  google?: string;
  naver?: string;
  gradecal?: string;
}): Metadata["verification"] | undefined {
  const google = codes.google?.trim();
  const other = {
    ...(codes.naver?.trim() ? { "naver-site-verification": codes.naver.trim() } : {}),
    ...(codes.gradecal?.trim() ? { "gradecal-verify": codes.gradecal.trim() } : {}),
  };
  const hasOther = Object.keys(other).length > 0;
  if (!google && !hasOther) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(hasOther ? { other } : {}),
  };
}
