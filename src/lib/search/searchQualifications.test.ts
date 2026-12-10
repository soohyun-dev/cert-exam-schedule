import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { parseQualificationListXml } from "../data/qualifications";
import { aliasesOf } from "../data/aliases";
import { searchQualifications, type SearchItem } from "./searchQualifications";

const items: SearchItem[] = parseQualificationListXml(readFixture("jm-list.xml")).map((q) => ({
  name: q.name,
  slug: q.slug,
  grade: q.grade,
  aliases: aliasesOf(q.name),
}));

const names = (query: string, limit?: number) => searchQualifications(items, query, limit).map((i) => i.name);

describe("searchQualifications (실제 종목 목록)", () => {
  it("완성형: 앞에서 맞는 짧은 이름이 먼저", () => {
    expect(names("전기기사")[0]).toBe("전기기사");
    expect(names("전기").slice(0, 3)).toEqual(expect.arrayContaining(["전기기사", "전기기능사"]));
  });

  it("초성 검색: ㅈㄱㄱㅅ → 전기기사", () => {
    expect(names("ㅈㄱㄱㅅ")[0]).toBe("전기기사");
  });

  it("초성 검색: ㅈㅂㅊㄹ → 정보처리 종목들", () => {
    expect(names("ㅈㅂㅊㄹ")).toEqual(expect.arrayContaining(["정보처리기사", "정보처리산업기사"]));
  });

  it("줄임말: 정처기 → 정보처리기사", () => {
    expect(names("정처기")[0]).toBe("정보처리기사");
  });

  it("괄호가 있는 종목도 띄어쓰기 없이 검색", () => {
    expect(names("소방설비기사전기")[0]).toBe("소방설비기사(전기분야)");
  });

  it("빈 검색어는 결과 없음, 개수 제한", () => {
    expect(names("  ")).toEqual([]);
    expect(names("기사", 5)).toHaveLength(5);
  });

  it("인기 순위가 같은 조건에서 앞선다", () => {
    const ranked: SearchItem[] = [
      { name: "가나다기사", slug: "a", grade: "기사" },
      { name: "가나라기사", slug: "b", grade: "기사", popularity: 1 },
    ];
    expect(searchQualifications(ranked, "가나")[0].slug).toBe("b");
  });
});
