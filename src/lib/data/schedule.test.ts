import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { ApiError } from "./errors";
import { compareRounds, normalizeProfessionalRounds, normalizeRounds, parseScheduleJson, parseSchedulePage } from "./schedule";

const itemsOf = (fixture: string) => parseScheduleJson(readFixture(fixture)).items;
const roundsOf = (fixture: string) => normalizeRounds(itemsOf(fixture));

describe("parseSchedulePage", () => {
  it("정상 응답에서 item과 totalCount를 꺼낸다", () => {
    const page = parseScheduleJson(readFixture("schd-2026-T-p1.json"));
    expect(page.items).toHaveLength(50);
    expect(page.totalCount).toBe(74);
  });

  it("결과 0건도 처리한다", () => {
    const page = parseScheduleJson(readFixture("schd-2027-T-jm1150.json"));
    expect(page.items).toEqual([]);
    expect(page.totalCount).toBe(0);
  });

  it("resultCode가 00이 아니면 ApiError", () => {
    const tooMany = {
      header: {
        resultCode: "930",
        resultMsg: "한 페이지당 조회 가능한 최대 목록 수는 50개를 넘을 수 없습니다.",
      },
    };
    expect(() => parseSchedulePage(tooMany)).toThrow(ApiError);
  });

  it("게이트웨이 오류 형식(OpenAPI_ServiceResponse)도 ApiError", () => {
    const gateway = {
      OpenAPI_ServiceResponse: {
        cmmMsgHeader: {
          errMsg: "SERVICE_KEY_IS_NOT_REGISTERED_ERROR",
          returnReasonCode: "30",
        },
      },
    };
    expect(() => parseSchedulePage(gateway)).toThrow(/SERVICE_KEY/);
  });

  it("JSON이 아닌 응답은 ApiError", () => {
    expect(() => parseScheduleJson("<html>")).toThrow(ApiError);
  });
});

describe("normalizeRounds (실제 응답)", () => {
  it("전기기사 2026: 2행씩 온 회차를 3개 회차로 묶고 정기/추가 접수를 나눈다", () => {
    const rounds = roundsOf("schd-2026-T-jm1150.json");
    expect(rounds.map((r) => r.round)).toEqual([1, 2, 3]);
    expect(rounds[0]).toEqual({
      year: 2026,
      round: 1,
      description: "국가기술자격 기사 (2026년도 제1회)",
      writtenReg: { start: "2026-01-12", end: "2026-01-15" },
      writtenRegExtra: { start: "2026-01-24", end: "2026-01-25" },
      writtenExam: { start: "2026-01-30", end: "2026-03-03" },
      writtenPass: "2026-03-11",
      practicalReg: { start: "2026-03-23", end: "2026-04-13" },
      practicalExam: { start: "2026-04-18", end: "2026-05-06" },
      finalPass: "2026-06-05",
    });
    expect(rounds[2].writtenReg).toEqual({
      start: "2026-07-20",
      end: "2026-07-23",
    });
    expect(rounds[2].finalPass).toBe("2026-12-11");
  });

  it("정보처리기사는 전기기사와 같은 기사 회차 일정이다", () => {
    expect(roundsOf("schd-2026-T-jm1320.json")).toEqual(roundsOf("schd-2026-T-jm1150.json"));
  });

  it("전기기능사 2026: 정기 4회는 날짜순, 실기 단독(0회)은 맨 뒤", () => {
    const rounds = roundsOf("schd-2026-T-jm7780.json");
    expect(rounds.map((r) => r.round)).toEqual([1, 2, 3, 4, 0]);

    const zero = rounds.find((r) => r.round === 0)!;
    expect(zero.writtenReg).toBeNull();
    expect(zero.writtenExam).toBeNull();
    expect(zero.practicalExam).toEqual({
      start: "2026-06-13",
      end: "2026-06-24",
    });

    const fourth = rounds.find((r) => r.round === 4)!;
    expect(fourth.writtenReg).toEqual({
      start: "2026-08-24",
      end: "2026-08-27",
    });
    expect(fourth.writtenRegExtra).toEqual({
      start: "2026-09-10",
      end: "2026-09-11",
    });
  });

  it("상시검정 종목(한식조리기능사 2026)은 41회차, 회차당 1행", () => {
    const rounds = roundsOf("schd-2026-T-jm7910.json");
    expect(rounds).toHaveLength(41);
    expect(rounds.every((r) => r.writtenRegExtra === null)).toBe(true);

    const last = rounds.find((r) => r.round === 41)!;
    expect(last.writtenExam).toEqual({
      start: "2026-12-21",
      end: "2026-12-23",
    });
    expect(last.practicalReg).toBeNull();
  });

  it("행 순서가 뒤바뀌어 와도 이른 기간이 정기 접수다", () => {
    const [first] = normalizeRounds([...itemsOf("schd-2026-T-jm1150.json")].reverse());
    expect(first.writtenReg?.start).toBe("2026-01-12");
    expect(first.writtenRegExtra?.start).toBe("2026-01-24");
  });

  it("행이 하나뿐인 회차는 추가 접수가 null", () => {
    const [round] = normalizeRounds(itemsOf("schd-2027-T-p1.json").slice(0, 1));
    expect(round.year).toBe(2027);
    expect(round.writtenRegExtra).toBeNull();
    expect(round.practicalExam).toBeNull();
  });
});

describe("normalizeProfessionalRounds (국가전문자격 실제 응답)", () => {
  const roundsOf = (fixture: string) => normalizeProfessionalRounds(parseScheduleJson(readFixture(fixture)).items);

  it("공인노무사: 한 회차의 1차·2차·3차를 시험일 순 단계로", () => {
    const [round] = roundsOf("schd-2026-S-jm9500.json");
    expect(round).toMatchObject({
      year: 2026,
      round: 35,
      description: "전문자격 (2026년도 35회)",
    });
    expect(round.stages?.map((s) => s.label)).toEqual(["1차", "2차", "3차"]);
    expect(round.stages?.[0]).toEqual({
      label: "1차",
      reg: { start: "2026-03-30", end: "2026-04-03" },
      exam: { start: "2026-05-23", end: "2026-05-23" },
      pass: "2026-06-24",
    });
    // 필기/실기 필드에는 1·2단계, 최종 발표는 마지막 단계
    expect(round.writtenExam?.start).toBe("2026-05-23");
    expect(round.practicalExam?.start).toBe("2026-08-29");
    expect(round.finalPass).toBe("2026-12-09");
  });

  it("관광통역안내사(영어): 행 순서와 무관하게 필기 → 면접", () => {
    const [round] = roundsOf("schd-2026-S-jm9661.json");
    expect(round.stages?.map((s) => s.label)).toEqual(["필기", "면접"]);
  });

  it("같은 날 치르는 단계는 1차 → 2차 (공인중개사 1·2차 동시 시행)", () => {
    const [row] = parseScheduleJson(readFixture("schd-2026-S-jm9641.json")).items;
    const sameDay = { ...row, implSeq: 37, docExamStartDt: "20261031", docExamEndDt: "20261031" };
    const [round] = normalizeProfessionalRounds([
      { ...sameDay, description: "전문자격 (2026년도 37회 2차)" },
      { ...sameDay, description: "전문자격 (2026년도 37회 1차)" },
    ]);
    expect(round.stages?.map((s) => s.label)).toEqual(["1차", "2차"]);
  });

  it("세무사: 1차·2차", () => {
    const [round] = roundsOf("schd-2026-S-jm9641.json");
    expect(round.round).toBe(63);
    expect(round.stages?.map((s) => s.label)).toEqual(["1차", "2차"]);
  });
});

describe("회차 순서", () => {
  it("실기 단독 회차(제0회)는 일정이 일러도 그해 정기 회차 뒤로", () => {
    const base = { description: "", writtenReg: null, writtenRegExtra: null, writtenExam: null, writtenPass: null, practicalReg: null, practicalExam: null, finalPass: null };
    const practicalOnly = { ...base, year: 2026, round: 0, practicalReg: { start: "2026-01-02", end: "2026-01-05" } };
    const first = { ...base, year: 2026, round: 1, writtenReg: { start: "2026-01-12", end: "2026-01-15" } };
    const nextYear = { ...base, year: 2027, round: 1, writtenReg: { start: "2027-01-12", end: "2027-01-15" } };
    expect([nextYear, practicalOnly, first].sort(compareRounds).map((r) => `${r.year}-${r.round}`)).toEqual(["2026-1", "2026-0", "2027-1"]);
  });
});
