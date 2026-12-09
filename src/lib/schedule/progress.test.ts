import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeRounds, parseScheduleJson } from "../data/schedule";
import { roundSteps } from "./progress";

const [round1] = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const states = (today: string) => roundSteps(round1, today).map((s) => `${s.label}:${s.state}`);

describe("roundSteps (전기기사 2026 제1회)", () => {
  it("필기 접수는 정기~추가 접수(01.12~01.25)를 한 단계로", () => {
    expect(roundSteps(round1, "2026-01-01")[0].period).toEqual({ start: "2026-01-12", end: "2026-01-25" });
  });

  it("시작 전이면 첫 단계가 next", () => {
    expect(states("2026-01-01")[0]).toBe("필기 접수:next");
  });

  it("접수 마감일 당일은 current, 다음 날은 done이고 그다음 단계가 next", () => {
    expect(states("2026-01-25")[0]).toBe("필기 접수:current");
    expect(states("2026-01-26").slice(0, 2)).toEqual(["필기 접수:done", "필기시험:next"]);
  });

  it("발표일 당일만 current", () => {
    expect(states("2026-03-11")[2]).toBe("필기 발표:current");
    expect(states("2026-03-12")[2]).toBe("필기 발표:done");
  });

  it("모두 끝나면 전부 done", () => {
    expect(roundSteps(round1, "2026-12-31").every((s) => s.state === "done")).toBe(true);
  });
});
