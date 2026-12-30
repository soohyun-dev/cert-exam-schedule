import { describe, expect, it } from "vitest";
import { siteVerification } from "./verification";

describe("siteVerification", () => {
  it("코드가 하나도 없으면 태그를 만들지 않는다", () => {
    expect(siteVerification({})).toBeUndefined();
    expect(siteVerification({ google: " ", naver: "" })).toBeUndefined();
  });

  it("구글은 google, 네이버는 naver-site-verification 메타로 넣는다", () => {
    expect(siteVerification({ google: "g-code", naver: "n-code" })).toEqual({
      google: "g-code",
      other: { "naver-site-verification": "n-code" },
    });
  });

  it("있는 것만 넣는다", () => {
    expect(siteVerification({ naver: "n-code" })).toEqual({ other: { "naver-site-verification": "n-code" } });
  });

  it("성적 계산기 확인 코드는 gradecal-verify 메타로 네이버와 함께 넣는다", () => {
    expect(siteVerification({ naver: "n-code", gradecal: " gc-code " })).toEqual({
      other: { "naver-site-verification": "n-code", "gradecal-verify": "gc-code" },
    });
  });
});
