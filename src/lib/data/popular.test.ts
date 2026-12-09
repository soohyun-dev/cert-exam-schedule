import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { POPULAR_PROFESSIONAL, POPULAR_QUALIFICATIONS } from "./popular";
import { parseQualificationListXml } from "./qualifications";

describe("인기 종목 목록", () => {
  const qualifications = parseQualificationListXml(readFixture("jm-list.xml"));
  const gradeOf = new Map(qualifications.map((q) => [q.name, q.grade]));

  it("모두 실제 종목명이다 (바로가기 링크가 깨지지 않게)", () => {
    for (const name of [...POPULAR_QUALIFICATIONS, ...POPULAR_PROFESSIONAL]) expect(gradeOf.has(name), name).toBe(true);
  });

  it("전문자격 목록에는 국가전문자격만", () => {
    for (const name of POPULAR_PROFESSIONAL) expect(gradeOf.get(name), name).toBe("전문자격");
  });
});
