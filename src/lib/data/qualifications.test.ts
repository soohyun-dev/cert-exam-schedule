import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { ApiError } from "./errors";
import { parseQualificationListXml, toGrade, toSlug } from "./qualifications";

describe("parseQualificationListXml (실제 응답)", () => {
  const qualifications = parseQualificationListXml(readFixture("jm-list.xml"));
  const byName = Object.fromEntries(qualifications.map((q) => [q.name, q]));

  it("국가기술자격(T) 513개와 국가전문자격(S) 100개", () => {
    expect(qualifications.filter((q) => q.grade !== "전문자격")).toHaveLength(513);
    expect(qualifications.filter((q) => q.grade === "전문자격")).toHaveLength(100);
  });

  it("국가전문자격은 자격 계열명을 분야로", () => {
    expect(byName["세무사"]).toMatchObject({
      jmCd: "9641",
      grade: "전문자격",
      field: "세무사",
      slug: "세무사",
    });
    expect(byName["관광통역안내사(영어)"]).toMatchObject({
      grade: "전문자격",
      field: "관광통역안내사",
      slug: "관광통역안내사-영어",
    });
  });

  it("대상 종목의 코드·등급·slug", () => {
    expect(byName["전기기사"]).toMatchObject({
      jmCd: "1150",
      grade: "기사",
      slug: "전기기사",
    });
    expect(byName["정보처리기사"]).toMatchObject({
      jmCd: "1320",
      grade: "기사",
    });
    expect(byName["전기기능사"]).toMatchObject({
      jmCd: "7780",
      grade: "기능사",
    });
    expect(byName["전기산업기사"]).toMatchObject({
      jmCd: "2140",
      grade: "산업기사",
    });
    expect(byName["미용사(일반)"]).toMatchObject({
      grade: "기능사",
      slug: "미용사-일반",
    });
    expect(byName["가스기술사"]).toMatchObject({
      jmCd: "0752",
      grade: "기술사",
    });
  });

  it("slug는 모두 고유하다", () => {
    expect(new Set(qualifications.map((q) => q.slug)).size).toBe(qualifications.length);
  });

  it("게이트웨이 오류 응답은 ApiError", () => {
    const xml =
      "<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE ERROR</errMsg><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>";
    expect(() => parseQualificationListXml(xml)).toThrow(ApiError);
  });
});

describe("toGrade", () => {
  it("seriesnm '기사'는 종목명으로 기사/산업기사를 나눈다", () => {
    expect(toGrade("기사", "소방설비산업기사(전기분야)")).toBe("산업기사");
    expect(toGrade("기사", "소방설비기사(전기분야)")).toBe("기사");
  });

  it("국가기술자격 등급이 아니면 null", () => {
    expect(toGrade("관광통역안내사", "x")).toBeNull();
  });
});

describe("toSlug", () => {
  it("괄호·가운뎃점을 하이픈으로 바꾼다", () => {
    expect(toSlug("소방설비기사(전기분야)")).toBe("소방설비기사-전기분야");
    expect(toSlug("항공전기·전자정비기능사")).toBe("항공전기-전자정비기능사");
  });
});
