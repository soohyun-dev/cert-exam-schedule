import { describe, expect, it } from "vitest";
import { toSlug } from "../data/qualifications";
import { STARTER_FAVORITES } from "./starters";

describe("STARTER_FAVORITES", () => {
  it("인기 종목 앞쪽 6개, 주소는 사이트 규칙(toSlug)과 같음", () => {
    expect(STARTER_FAVORITES).toHaveLength(6);
    expect(STARTER_FAVORITES[0]).toEqual({ slug: "정보처리기사", name: "정보처리기사" });
    for (const item of STARTER_FAVORITES) expect(item.slug).toBe(toSlug(item.name));
  });
});
