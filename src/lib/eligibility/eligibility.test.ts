import { describe, expect, it } from "vitest";
import { judgeEligibility, type EligibilityAnswers } from "./eligibility";

const answers = (overrides: Partial<EligibilityAnswers> = {}): EligibilityAnswers => ({ held: null, education: "highSchool", years: 0, extras: [], ...overrides });
const numbersOf = (result: ReturnType<typeof judgeEligibility>) => (result.kind === "notYet" ? [] : result.clauses.map((clause) => clause.no));

describe("judgeEligibility", () => {
  it("기능사는 제한 없음", () => {
    expect(judgeEligibility("기능사", answers()).kind).toBe("eligible");
  });

  it("4년제 졸업예정자는 기사 4호(관련학과 확인 전제)", () => {
    const result = judgeEligibility("기사", answers({ education: "universityExpected" }));
    expect(result.kind).toBe("conditional");
    expect(numbersOf(result)).toEqual([4]);
  });

  it("외국 동일 종목 자격은 확인할 것 없이 응시 가능", () => {
    expect(judgeEligibility("기술사", answers({ extras: ["foreign"] })).kind).toBe("eligible");
  });

  it("경력 경계: 기사 9호는 4년부터", () => {
    expect(judgeEligibility("기사", answers({ years: 3 })).kind).toBe("notYet");
    expect(numbersOf(judgeEligibility("기사", answers({ years: 4 })))).toEqual([9]);
  });

  it("기능사 + 1년이면 산업기사 1호, 기사는 아직 (기능사 + 3년 필요)", () => {
    expect(numbersOf(judgeEligibility("산업기사", answers({ held: "기능사", years: 1 })))).toContain(1);
    const engineer = judgeEligibility("기사", answers({ held: "기능사", years: 1 }));
    expect(engineer.kind).toBe("notYet");
    expect(engineer.kind === "notYet" && engineer.nearest[0]).toMatchObject({ clause: { no: 2 }, gaps: [{ kind: "years", short: 2 }] });
  });

  it("아무것도 없으면 가장 가까운 길: 경력 2년(6호) → 기능사 따고 1년(1호)", () => {
    const result = judgeEligibility("산업기사", answers());
    expect(result.kind === "notYet" && result.nearest.map(({ clause }) => clause.no)).toEqual([6, 1]);
  });

  it("같은 등급의 다른 종목: 기술사 5호는 기술사, 기능장 5호는 기능장만", () => {
    expect(numbersOf(judgeEligibility("기술사", answers({ held: "기술사" })))).toEqual([5]);
    expect(numbersOf(judgeEligibility("기능장", answers({ held: "기술사" })))).toEqual([]);
  });
});
