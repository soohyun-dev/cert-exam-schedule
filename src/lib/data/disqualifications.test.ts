import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { isSameDisqualifications, parseDisqualificationXml } from "./disqualifications";

describe("parseDisqualificationXml", () => {
  const parsed = parseDisqualificationXml(readFixture("disq-list.xml"));

  it("종목명별로 순번 순서의 결격사유", () => {
    expect(Object.keys(parsed)).toEqual(["공인노무사", "가맹거래사"]);
    expect(parsed["공인노무사"]).toHaveLength(9);
    expect(parsed["공인노무사"][0]).toBe("미성년자");
  });

  it("오류 응답은 예외", () => {
    expect(() => parseDisqualificationXml("<response><header><resultCode>30</resultCode><resultMsg>SERVICE KEY IS NOT REGISTERED ERROR.</resultMsg></header></response>")).toThrow();
  });

  it("내용 비교", () => {
    expect(isSameDisqualifications(parsed, { ...parsed })).toBe(true);
    expect(isSameDisqualifications(parsed, {})).toBe(false);
  });
});
