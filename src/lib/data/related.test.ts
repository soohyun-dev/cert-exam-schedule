import { describe, expect, it } from "vitest";
import { gradeLadderOf, sameFieldPopular, stemOf } from "./related";
import type { Grade, Qualification } from "./types";

const q = (name: string, grade: Grade, subField = "전기"): Qualification => ({ jmCd: name, name, slug: name, grade, field: "전기.전자", subField });

const all = [
  q("전기기사", "기사"),
  q("전기산업기사", "산업기사"),
  q("전기기능사", "기능사"),
  q("전기기능장", "기능장"),
  q("전기공사기사", "기사"),
  q("발송배전기술사", "기술사"),
  q("전자기사", "기사", "전자"),
  q("세무사", "전문자격", "회계"),
];

describe("다음 자격증", () => {
  it("이름에서 등급을 떼어 줄기를 찾는다", () => {
    expect(stemOf(q("전기산업기사", "산업기사"))).toBe("전기");
    expect(stemOf(q("세무사", "전문자격"))).toBeNull();
  });

  it("같은 줄기의 등급을 낮은 등급부터", () => {
    expect(gradeLadderOf(all[0], all).map((x) => x.name)).toEqual(["전기기능사", "전기산업기사", "전기기사", "전기기능장"]);
  });

  it("다른 등급이 없으면 사다리 없음", () => {
    expect(gradeLadderOf(all[5], all)).toEqual([]);
  });

  it("같은 직무분야는 응시자 많은 순, 사다리·자기 제외", () => {
    const examinees: Record<string, number> = { 전기공사기사: 100, 발송배전기술사: 500 };
    expect(sameFieldPopular(all[0], all, (jmCd) => examinees[jmCd] ?? 0).map((x) => x.name)).toEqual(["발송배전기술사", "전기공사기사"]);
  });
});
