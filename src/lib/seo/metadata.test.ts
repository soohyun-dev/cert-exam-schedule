import { describe, expect, it } from "vitest";
import { pageMetadata } from "./metadata";

const BASE = { title: "소개", description: "데이터 출처 안내", path: "/about" };

describe("pageMetadata 공유 이미지", () => {
  it("기본은 사이트 공유 이미지 (큰 카드인데 그림 없는 미리보기 방지)", () => {
    const metadata = pageMetadata(BASE);
    expect(metadata.openGraph?.images).toEqual(["/opengraph-image"]);
    expect(metadata.twitter?.images).toEqual(["/opengraph-image"]);
  });

  it("자기 opengraph-image 파일이 있는 경로는 이미지를 넣지 않아 파일이 쓰이게", () => {
    const metadata = pageMetadata({ ...BASE, hasOwnImage: true });
    expect(metadata.openGraph?.images).toBeUndefined();
    expect(metadata.twitter?.images).toBeUndefined();
  });
});
