import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { aggregateByName, parseResidenceXml } from "./regions";

describe("parseResidenceXml", () => {
  it("실제 응답: 종목명·거주지·접수자 수와 전체 건수", () => {
    const { rows, totalCount } = parseResidenceXml(readFixture("abd-2025-40.xml"));
    expect(rows[0]).toEqual({ name: "굴착기운전기능사", region: "경기", count: 27 });
    expect(totalCount).toBeGreaterThan(rows.length);
  });
});

describe("aggregateByName", () => {
  it("회차·지사가 달라도 거주지별로 더하고 많은 순, 미상은 합계에만", () => {
    const result = aggregateByName([
      { name: "A", region: "서울", count: 3 },
      { name: "A", region: "경기", count: 5 },
      { name: "A", region: "서울", count: 4 },
      { name: "A", region: "미상", count: 1 },
    ]);
    expect(result.get("A")).toEqual({ total: 13, regions: [["서울", 7], ["경기", 5]] });
  });
});
