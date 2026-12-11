import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { normalizeProfessionalRounds, normalizeRounds, parseScheduleJson } from "../data/schedule";
import type { ExamRound, Qualification } from "../data/types";
import { buildRoundGroups, groupsStillShown, roundGroupMembersOf, type RoundGroup } from "./roundGroups";

const roundsOf = (fixture: string) => normalizeRounds(parseScheduleJson(readFixture(fixture)).items);
const qualification = (name: string, grade: Qualification["grade"]): Qualification => ({
  jmCd: name,
  name,
  slug: name,
  grade,
  field: "",
  subField: "",
});

const engineerRounds = roundsOf("schd-2026-T-jm1150.json");
const craftsmanRounds = roundsOf("schd-2026-T-jm7780.json");

const entries = [
  { qualification: qualification("전기기사", "기사"), rounds: engineerRounds },
  {
    qualification: qualification("정보처리기사", "기사"),
    rounds: engineerRounds,
  },
  {
    qualification: qualification("전기산업기사", "산업기사"),
    rounds: engineerRounds,
  },
  {
    qualification: qualification("전기기능사", "기능사"),
    rounds: craftsmanRounds,
  },
];

describe("buildRoundGroups", () => {
  const groups = buildRoundGroups(entries, ["정보처리기사", "전기기사"]);

  it("일정이 같은 회차끼리 묶는다 (기사 3 + 기능사 5)", () => {
    expect(groups).toHaveLength(8);
  });

  it("묶음 제목에 등급들을 순서대로 붙인다", () => {
    const first = groups.find((g) => g.round.round === 1 && g.qualificationCount === 3)!;
    expect(first.title).toBe("기사·산업기사 2026년 제1회");
  });

  it("예시 종목은 인기 순, 그다음 가나다 순", () => {
    const first = groups.find((g) => g.title === "기사·산업기사 2026년 제1회")!;
    expect(first.examples.map((e) => e.name)).toEqual(["정보처리기사", "전기기사", "전기산업기사"]);
  });

  it("예시 개수를 제한한다", () => {
    const [group] = buildRoundGroups(entries, [], 2).filter((g) => g.qualificationCount === 3);
    expect(group.examples).toHaveLength(2);
  });

  it("key는 고유하다", () => {
    expect(new Set(groups.map((g) => g.key)).size).toBe(groups.length);
  });
});

describe("buildRoundGroups 국가전문자격 제목", () => {
  it("등급 대신 자격 계열명으로", () => {
    const [round] = normalizeProfessionalRounds(parseScheduleJson(readFixture("schd-2026-S-jm9661.json")).items);
    const english = {
      jmCd: "9661",
      name: "관광통역안내사(영어)",
      slug: "a",
      grade: "전문자격" as const,
      field: "관광통역안내사",
      subField: "",
    };
    const japanese = {
      ...english,
      jmCd: "9662",
      name: "관광통역안내사(일어)",
      slug: "b",
    };
    const [group] = buildRoundGroups([
      { qualification: english, rounds: [round] },
      { qualification: japanese, rounds: [round] },
    ]);
    expect(group.title).toBe("관광통역안내사 2026년 제26회");
    expect(group.qualificationCount).toBe(2);
  });
});

describe("roundGroupMembersOf", () => {
  it("홈 카드와 같은 묶음 키로 전체 종목을 인기 순으로", () => {
    const rounds = roundsOf("schd-2026-T-jm1150.json");
    const entries = ["가기사", "나기사", "다기사", "라기사", "마기사", "바기사"].map((name) => ({ qualification: qualification(name, "기사"), rounds }));
    const [group] = buildRoundGroups(entries, ["바기사"]);
    const members = roundGroupMembersOf(entries, ["바기사"]);
    expect(group.examples).toHaveLength(4);
    expect(members[group.key].map((member) => member.name)).toEqual(["바기사", "가기사", "나기사", "다기사", "라기사", "마기사"]);
  });
});


describe("groupsStillShown", () => {
  it("이번 달 1일 전에 끝난 회차 묶음은 뺀다 (이번 달에 끝난 건 남김)", () => {
    const emptyRound: ExamRound = {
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
    const group = (finalPass: string) => ({ round: { ...emptyRound, finalPass } }) as RoundGroup;
    const groups = [group("2026-11-30"), group("2026-12-01"), group("2027-03-01")];
    expect(groupsStillShown(groups, "2026-12-11").map((g) => g.round.finalPass)).toEqual(["2026-12-01", "2027-03-01"]);
  });
});
