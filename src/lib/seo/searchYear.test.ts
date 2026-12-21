import { describe, expect, it } from "vitest";
import { normalizeRounds, parseScheduleJson } from "@/lib/data/schedule";
import { readFixture } from "@/test/fixtures";
import { searchYearLabel, searchYearOf } from "./searchYear";

const rounds2026 = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const lastDay = rounds2026.flatMap((r) => [r.finalPass, r.practicalExam?.end]).filter(Boolean).sort().at(-1)!;

describe("검색 제목에 앞세울 해", () => {
  it("올해 일정이 남아 있으면 올해", () => {
    const result = searchYearOf([{ year: 2026, rounds: rounds2026 }, { year: 2027, rounds: [] }], 2026, "2026-06-01");
    expect(searchYearLabel(result)).toBe("2026");
  });

  it("마지막 일정 당일까지는 올해, 다음 날부터 내년(공고 전이면 예상)", () => {
    const years = [{ year: 2026, rounds: rounds2026 }, { year: 2027, rounds: [] }];
    expect(searchYearOf(years, 2026, lastDay).year).toBe(2026);
    const after = searchYearOf(years, 2026, "2026-12-31");
    expect(after).toEqual({ year: 2027, baseYear: 2026, isEstimate: true });
    expect(searchYearLabel(after)).toBe("2027 예상·2026");
  });

  it("내년이 공고되면 예상 없이 내년", () => {
    const years = [{ year: 2026, rounds: rounds2026 }, { year: 2027, rounds: rounds2026 }];
    expect(searchYearLabel(searchYearOf(years, 2026, "2026-12-31"))).toBe("2027");
  });

  it("내년에 시험이 없다고 공고된 종목은 올해가 끝나도 올해", () => {
    const years = [{ year: 2026, rounds: rounds2026 }, { year: 2027, rounds: [], announcement: { notHeld: true } }];
    expect(searchYearOf(years, 2026, "2026-12-31")).toEqual({ year: 2026, baseYear: 2026, isEstimate: false });
  });

  it("올해 일정이 없으면(미공고·없는 종목) 올해 그대로", () => {
    expect(searchYearOf([{ year: 2026, rounds: [] }], 2026, "2026-12-31").year).toBe(2026);
  });
});
