import { describe, expect, it } from "vitest";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { readFixture } from "@/test/fixtures";
import { exemptionEndOf, exemptionOf, passedWrittenRounds } from "./exemption";

// 전기기사 2026: 1회 필기 발표 03.11·실기 접수 03.23~04.13, 2회 실기 접수 06.22~07.13, 3회 실기 접수 09.21~10.19
const rounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

describe("필기 면제 기간", () => {
  it("발표일 2년 뒤 같은 날 (윤일은 2월 28일)", () => {
    expect(exemptionEndOf("2026-03-11")).toBe("2028-03-11");
    expect(exemptionEndOf("2028-02-29")).toBe("2030-02-28");
  });

  it("고를 수 있는 회차는 필기 발표가 난 회차, 최근 순", () => {
    expect(passedWrittenRounds(rounds, "2026-06-10").map(({ round }) => round.round)).toEqual([2, 1]);
    expect(passedWrittenRounds(rounds, "2026-03-10")).toEqual([]);
  });

  it("면제 기간 안의 실기 회차와, 데이터 다음 해들의 예상 회차", () => {
    const result = exemptionOf(rounds, "2026-03-11", "2026-03-12");
    expect(result.end).toBe("2028-03-11");
    expect(result.chances.map((chance) => chance.key)).toEqual(["2026-1", "2026-2", "2026-3"]);
    expect(result.chances.every((chance) => chance.fit === "ok")).toBe(true);
    // 2027년은 공고 전 → 2026 같은 회차로 예상, 2028년 1회 실기 접수(3월 말)는 면제 끝(3.11) 뒤라 빠짐
    expect(result.estimated.map((chance) => chance.key)).toEqual(["2027-1", "2027-2", "2027-3"]);
    expect(result.estimated[0].registrationWhen).toBe("3월 말~4월 중순");
  });

  it("이미 끝난 접수는 빼고, 접수 기간 중에 면제가 끝나면 edge", () => {
    const result = exemptionOf(rounds, "2024-04-01", "2026-04-01");
    expect(result.chances.map((chance) => chance.key)).toEqual(["2026-1"]);
    expect(result.chances[0].fit).toBe("edge");
    expect(result.daysLeft).toBe(0);
  });
});
