import { describe, expect, it } from "vitest";
import { aliasesOf, nameWithAlias } from "./aliases";

describe("aliasesOf", () => {
  it("이름으로 찾는다", () => {
    expect(aliasesOf("정보처리기사")).toEqual(["정처기"]);
    expect(aliasesOf("전기기사")).toEqual([]);
  });

  it("언어별 관광통역안내사는 모두 '관통사'", () => {
    expect(aliasesOf("관광통역안내사(영어)")).toEqual(["관통사"]);
    expect(aliasesOf("관광통역안내사(일본어)")).toEqual(["관통사"]);
  });

  it("제목용 이름: 첫 줄임말을 괄호로", () => {
    expect(nameWithAlias("정보처리기사")).toBe("정보처리기사(정처기)");
    expect(nameWithAlias("사회조사분석사2급")).toBe("사회조사분석사2급(사조사)");
    expect(nameWithAlias("전기기사")).toBe("전기기사");
  });
});
