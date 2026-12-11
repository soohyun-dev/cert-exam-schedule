import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * 사이트 전체 링크. 화면에 보이는 링크마다 다음 페이지 데이터를 미리 받는 Next 기본 동작(prefetch)을 끈다.
 * 켜 두면 페이지 하나 열 때 메뉴·목록 링크의 페이지 데이터를 수백 KB~1MB 더 받는다(대부분 안 누름).
 * 정적 파일이라 누른 뒤 받아도 빠르다. 꼭 미리 받아야 하는 링크만 prefetch를 직접 넘긴다.
 */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
