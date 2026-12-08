import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ApiError,
  normalizeRounds,
  parsePeriod,
  parseQualificationListXml,
  parseSchedulePage,
  parseYmd,
  toGrade,
  toSlug,
} from "./normalize";

const fixture = (name: string) => readFileSync(path.join(__dirname, "../../../fixtures", name), "utf8");
const jsonFixture = (name: string) => JSON.parse(fixture(name));

describe("parseYmd / parsePeriod", () => {
  it("YYYYMMDD를 ISO 날짜로 바꾼다", () => {
    expect(parseYmd("20260112")).toBe("2026-01-12");
    expect(parseYmd(20260112)).toBe("2026-01-12");
  });
  it("빈 값·잘못된 값은 null", () => {
    expect(parseYmd("")).toBeNull();
    expect(parseYmd(undefined)).toBeNull();
    expect(parseYmd("2026-01-12")).toBeNull();
    expect(parseYmd("20261340")).toBeNull();
  });
  it("기간: 둘 다 있으면 기간, 한쪽만 있으면 하루, 둘 다 없으면 null", () => {
    expect(parsePeriod("20260112", "20260115")).toEqual({ start: "2026-01-12", end: "2026-01-15" });
    expect(parsePeriod("20261127", "")).toEqual({ start: "2026-11-27", end: "2026-11-27" });
    expect(parsePeriod("", "")).toBeNull();
  });
});

describe("parseSchedulePage", () => {
  it("정상 응답에서 item과 totalCount를 꺼낸다", () => {
    const page = parseSchedulePage(jsonFixture("schd-2026-T-p1.json"));
    expect(page.items).toHaveLength(50);
    expect(page.totalCount).toBe(74);
  });
  it("결과 0건도 처리한다", () => {
    const page = parseSchedulePage(jsonFixture("schd-2027-T-jm1150.json"));
    expect(page.items).toEqual([]);
    expect(page.totalCount).toBe(0);
  });
  it("resultCode가 00이 아니면 ApiError", () => {
    const bad = { header: { resultCode: "930", resultMsg: "한 페이지당 조회 가능한 최대 목록 수는 50개를 넘을 수 없습니다." } };
    expect(() => parseSchedulePage(bad)).toThrow(ApiError);
  });
  it("게이트웨이 오류 형식(OpenAPI_ServiceResponse)도 ApiError", () => {
    const bad = { OpenAPI_ServiceResponse: { cmmMsgHeader: { errMsg: "SERVICE_KEY_IS_NOT_REGISTERED_ERROR", returnReasonCode: "30" } } };
    expect(() => parseSchedulePage(bad)).toThrow(/SERVICE_KEY/);
  });
});

describe("normalizeRounds (실제 응답)", () => {
  it("전기기사 2026: 2행씩 온 회차를 3개 회차로 묶고 정기/추가 접수를 나눈다", () => {
    const rounds = normalizeRounds(parseSchedulePage(jsonFixture("schd-2026-T-jm1150.json")).items);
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
    expect(rounds[2].writtenReg).toEqual({ start: "2026-07-20", end: "2026-07-23" });
    expect(rounds[2].finalPass).toBe("2026-12-11");
  });

  it("정보처리기사는 전기기사와 같은 기사 회차 일정이다", () => {
    const a = normalizeRounds(parseSchedulePage(jsonFixture("schd-2026-T-jm1150.json")).items);
    const b = normalizeRounds(parseSchedulePage(jsonFixture("schd-2026-T-jm1320.json")).items);
    expect(b).toEqual(a);
  });

  it("전기기능사 2026: 정기 4회 + 실기 단독(0회)", () => {
    const rounds = normalizeRounds(parseSchedulePage(jsonFixture("schd-2026-T-jm7780.json")).items);
    expect(rounds).toHaveLength(5);
    const zero = rounds.find((r) => r.round === 0)!;
    expect(zero.writtenReg).toBeNull();
    expect(zero.writtenExam).toBeNull();
    expect(zero.practicalExam).toEqual({ start: "2026-06-13", end: "2026-06-24" });
    // 날짜순 정렬: 1회(1월) → 2회 → 0회(실기 접수 5월) → 3회 → 4회
    expect(rounds.map((r) => r.round)).toEqual([1, 2, 0, 3, 4]);
    const r4 = rounds.find((r) => r.round === 4)!;
    expect(r4.writtenReg).toEqual({ start: "2026-08-24", end: "2026-08-27" });
    expect(r4.writtenRegExtra).toEqual({ start: "2026-09-10", end: "2026-09-11" });
  });

  it("상시검정 종목(한식조리기능사 2026)은 41회차, 회차당 1행", () => {
    const rounds = normalizeRounds(parseSchedulePage(jsonFixture("schd-2026-T-jm7910.json")).items);
    expect(rounds).toHaveLength(41);
    expect(rounds.every((r) => r.writtenRegExtra === null)).toBe(true);
    const r41 = rounds.find((r) => r.round === 41)!;
    expect(r41.writtenExam).toEqual({ start: "2026-12-21", end: "2026-12-23" });
    expect(r41.practicalReg).toBeNull();
  });

  it("추가 접수 행 순서가 뒤바뀌어 와도 이른 기간이 정기 접수다", () => {
    const items = parseSchedulePage(jsonFixture("schd-2026-T-jm1150.json")).items;
    const rounds = normalizeRounds([...items].reverse());
    expect(rounds[0].writtenReg?.start).toBe("2026-01-12");
    expect(rounds[0].writtenRegExtra?.start).toBe("2026-01-24");
  });

  it("행이 하나뿐인 회차는 추가 접수가 null", () => {
    const items = parseSchedulePage(jsonFixture("schd-2027-T-p1.json")).items.slice(0, 1);
    const [r] = normalizeRounds(items);
    expect(r.year).toBe(2027);
    expect(r.writtenRegExtra).toBeNull();
    expect(r.practicalExam).toBeNull();
  });
});

describe("종목 목록", () => {
  const quals = parseQualificationListXml(fixture("jm-list.xml"));

  it("국가기술자격(T)만 남긴다", () => {
    expect(quals).toHaveLength(513);
  });

  it("대상 종목의 코드·등급을 맞게 만든다", () => {
    const byName = Object.fromEntries(quals.map((q) => [q.name, q]));
    expect(byName["전기기사"]).toMatchObject({ jmCd: "1150", grade: "기사", slug: "전기기사" });
    expect(byName["정보처리기사"]).toMatchObject({ jmCd: "1320", grade: "기사" });
    expect(byName["전기기능사"]).toMatchObject({ jmCd: "7780", grade: "기능사" });
    expect(byName["전기산업기사"]).toMatchObject({ jmCd: "2140", grade: "산업기사" });
    expect(byName["미용사(일반)"]).toMatchObject({ grade: "기능사", slug: "미용사-일반" });
    expect(byName["가스기술사"]).toMatchObject({ jmCd: "0752", grade: "기술사" });
  });

  it("slug는 모두 고유하다", () => {
    expect(new Set(quals.map((q) => q.slug)).size).toBe(quals.length);
  });

  it("오류 응답은 ApiError", () => {
    const xml = `<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE ERROR</errMsg><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>`;
    expect(() => parseQualificationListXml(xml)).toThrow(ApiError);
  });
});

describe("toGrade / toSlug", () => {
  it("seriesnm '기사'는 종목명으로 기사/산업기사를 나눈다", () => {
    expect(toGrade("기사", "소방설비산업기사(전기분야)")).toBe("산업기사");
    expect(toGrade("기사", "소방설비기사(전기분야)")).toBe("기사");
    expect(toGrade("관광통역안내사", "x")).toBeNull();
  });
  it("괄호·가운뎃점을 하이픈으로 바꾼다", () => {
    expect(toSlug("소방설비기사(전기분야)")).toBe("소방설비기사-전기분야");
    expect(toSlug("항공전기·전자정비기능사")).toBe("항공전기-전자정비기능사");
  });
});
