import { describe, expect, it } from "vitest";
import type { Qualification } from "../data/types";
import { fieldsOf, fieldSlugOf, ladderOf, MIN_FIELD_QUALIFICATIONS } from "./fields";

const q = (name: string, grade: Qualification["grade"], field: string): Qualification => ({ jmCd: name, name, slug: name, grade, field, subField: field });

describe("fieldsOf", () => {
  const electric = Array.from({ length: MIN_FIELD_QUALIFICATIONS }, (_, i) => q(`전기${i}`, "기사", "전기.전자"));
  it(`국가기술자격만, 종목 ${MIN_FIELD_QUALIFICATIONS}개 이상인 분야만, 이름은 가운뎃점·주소는 하이픈`, () => {
    const fields = fieldsOf([...electric, q("광산", "기사", "광업자원"), q("행정사", "전문자격", "행정사")]);
    expect(fields).toEqual([{ name: "전기.전자", label: "전기·전자", slug: "전기-전자", count: MIN_FIELD_QUALIFICATIONS }]);
  });
  it("slug", () => expect(fieldSlugOf("인쇄.목재.가구.공예")).toBe("인쇄-목재-가구-공예"));
});

describe("ladderOf", () => {
  it("기능사부터 등급 순, 없는 등급은 빼고 등급 안은 주어진 순서", () => {
    const ladder = ladderOf([q("b", "기사", "x"), q("a", "기능사", "x"), q("c", "기사", "x")], (x, y) => y.name.localeCompare(x.name));
    expect(ladder.map((step) => [step.grade, step.items.map((i) => i.name)])).toEqual([
      ["기능사", ["a"]],
      ["기사", ["c", "b"]],
    ]);
  });
});
