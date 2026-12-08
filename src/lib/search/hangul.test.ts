import { describe, expect, it } from "vitest";
import { charMatches, indexOfKorean, initialOf, normalizeForSearch } from "./hangul";

describe("initialOf", () => {
  it("한글 음절의 초성", () => {
    expect(initialOf("전")).toBe("ㅈ");
    expect(initialOf("까")).toBe("ㄲ");
    expect(initialOf("힣")).toBe("ㅎ");
  });

  it("한글 음절이 아니면 그대로", () => {
    expect(initialOf("A")).toBe("A");
    expect(initialOf("3")).toBe("3");
  });
});

describe("charMatches", () => {
  it("같은 글자, 또는 초성이 맞으면 true", () => {
    expect(charMatches("전", "전")).toBe(true);
    expect(charMatches("ㅈ", "전")).toBe(true);
    expect(charMatches("ㄱ", "전")).toBe(false);
  });
});

describe("indexOfKorean", () => {
  it("완성형 부분 일치", () => {
    expect(indexOfKorean("정보처리기사", "처리")).toBe(2);
  });

  it("초성만으로 검색", () => {
    expect(indexOfKorean("전기기사", "ㅈㄱㄱㅅ")).toBe(0);
    expect(indexOfKorean("정보처리기사", "ㅊㄹ")).toBe(2);
  });

  it("완성형과 초성 섞어 쓰기", () => {
    expect(indexOfKorean("전기기사", "전ㄱ기ㅅ")).toBe(0);
  });

  it("맞지 않으면 -1", () => {
    expect(indexOfKorean("전기기능사", "ㅈㄱㄱㅅ")).toBe(-1);
  });
});

describe("normalizeForSearch", () => {
  it("공백·괄호·가운뎃점을 지운다", () => {
    expect(normalizeForSearch("소방설비기사 (전기분야)")).toBe("소방설비기사전기분야");
    expect(normalizeForSearch("항공전기·전자")).toBe("항공전기전자");
  });
});
