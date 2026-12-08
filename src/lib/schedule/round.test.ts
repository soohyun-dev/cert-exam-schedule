import { describe, expect, it } from "vitest";
import type { ExamRound } from "../data/types";
import { lastDateOf } from "./round";

const EMPTY_ROUND: ExamRound = {
  year: 2026,
  round: 1,
  description: "",
  writtenReg: null,
  writtenRegExtra: null,
  writtenExam: null,
  writtenPass: null,
  practicalReg: null,
  practicalExam: null,
  finalPass: null,
};

describe("lastDateOf", () => {
  it("가장 늦은 날짜를 고른다", () => {
    const round = { ...EMPTY_ROUND, writtenExam: { start: "2026-01-30", end: "2026-03-03" }, finalPass: "2026-06-05" };
    expect(lastDateOf(round)).toBe("2026-06-05");
  });

  it("날짜가 없으면 null", () => {
    expect(lastDateOf(EMPTY_ROUND)).toBeNull();
  });
});
