import { describe, expect, it, vi } from "vitest";
import { readFixture } from "@/test/fixtures";
import {
  announcedGrades,
  archivedYears,
  checkYears,
  digestOf,
  EMPTY_HOLD_DAYS,
  holdSuddenEmpty,
  refreshPlan,
  pairKey,
  isCheckComplete,
  markChecked,
  runFullRefresh,
  type RefreshFetchers,
  type YearCheck,
} from "./refresh";
import { normalizeRounds, parseScheduleJson, type RawScheduleItem } from "./schedule";
import { lastCheckedAt, parseSnapshot, serializeSnapshot, type Snapshot } from "./snapshot";
import type { Qualification } from "./types";

const items2026 = [
  ...parseScheduleJson(readFixture("schd-2026-T-p1.json")).items,
  ...parseScheduleJson(readFixture("schd-2026-T-p2.json")).items,
];
const items2027 = parseScheduleJson(readFixture("schd-2027-T-p1.json")).items; // 기술사만 공고
const electricalRounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);

const ELECTRICAL: Qualification = {
  jmCd: "1150",
  name: "전기기사",
  slug: "전기기사",
  grade: "기사",
  field: "전기.전자",
  subField: "전기",
};
const ELECTRICAL_INDUSTRIAL: Qualification = {
  ...ELECTRICAL,
  jmCd: "2140",
  name: "전기산업기사",
  slug: "전기산업기사",
  grade: "산업기사",
};
const GAS_PE: Qualification = {
  ...ELECTRICAL,
  jmCd: "0752",
  name: "가스기술사",
  slug: "가스기술사",
  grade: "기술사",
};
const QUALIFICATIONS = [ELECTRICAL, ELECTRICAL_INDUSTRIAL, GAS_PE];

const NOW = new Date("2026-12-08T19:00:00Z");

function fakeFetchers(overrides: Partial<RefreshFetchers> = {}): RefreshFetchers {
  return {
    qualifications: vi.fn(async () => QUALIFICATIONS),
    yearItems: vi.fn(async (year: number) => (year === 2026 ? items2026 : items2027)),
    examRounds: vi.fn(async () => electricalRounds),
    ...overrides,
  };
}

const check = (year: number, items: RawScheduleItem[] | null, category: "T" | "S" = "T"): YearCheck => ({
  category,
  year,
  items,
  digest: items ? digestOf(items) : null,
});

const CHECKS = [check(2026, items2026), check(2027, items2027)];

function snapshotOf(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    version: 1,
    refreshedAt: "2026-12-05T19:00:00.000Z",
    years: [2026, 2027],
    yearDigests: { "2026": digestOf(items2026), "2027": digestOf(items2027) },
    qualifications: QUALIFICATIONS,
    schedules: {
      "1150": { "2026": { rounds: electricalRounds }, "2027": { rounds: [] } },
    },
    ...overrides,
  };
}

describe("digestOf", () => {
  it("행 순서가 달라도 같은 지문", () => {
    expect(digestOf([...items2026].reverse())).toBe(digestOf(items2026));
  });

  it("날짜 하나만 바뀌어도 다른 지문", () => {
    const changed = items2026.map((item, i) => (i === 0 ? { ...item, pracPassDt: "20261223" } : item));
    expect(digestOf(changed)).not.toBe(digestOf(items2026));
  });
});

describe("checkYears", () => {
  it("목록 조회에 실패한 연도는 digest가 null", async () => {
    const fetchers = fakeFetchers({
      yearItems: vi.fn(async () => Promise.reject(new Error("429"))),
    });
    const [result] = await checkYears([2026], fetchers);
    expect(result).toEqual({
      category: "T",
      year: 2026,
      items: null,
      digest: null,
    });
  });
});

describe("refreshPlan", () => {
  const reasons = (previous: Snapshot | null, checks: YearCheck[], now = NOW) => Object.fromEntries(refreshPlan(previous, checks, now));

  it("스냅샷이 없으면 모두 받는다", () => {
    expect(reasons(null, CHECKS)).toEqual({
      "2026": "no-snapshot",
      "2027": "no-snapshot",
    });
  });

  it("변경이 없고 7일이 안 지났으면 아무것도 받지 않는다", () => {
    expect(reasons(snapshotOf(), CHECKS)).toEqual({});
  });

  it("지문이 바뀐 연도만 받는다", () => {
    const previous = snapshotOf({
      yearDigests: { "2026": "old", "2027": digestOf(items2027) },
    });
    expect(reasons(previous, CHECKS)).toEqual({ "2026": "schedule-changed" });
  });

  it("목록 조회에 실패한 연도는 받지 않는다", () => {
    expect(reasons(snapshotOf(), [check(2026, null), check(2027, items2027)])).toEqual({});
  });

  it("지난 갱신에 실패한 항목이 남은 연도는 다시 받는다", () => {
    const failed = snapshotOf({
      schedules: {
        "1150": {
          "2026": {
            rounds: electricalRounds,
            fetchedAt: "2026-11-01T00:00:00.000Z",
          },
        },
      },
    });
    const missing = snapshotOf({
      schedules: { "1150": { "2026": { rounds: [], unavailable: true } } },
    });
    expect(reasons(failed, CHECKS)).toEqual({ "2026": "incomplete" });
    expect(reasons(missing, CHECKS)).toEqual({ "2026": "incomplete" });
  });

  it("새로 생긴 (구분, 연도)는 받는다 (해가 바뀌거나 국가전문자격이 추가될 때)", () => {
    expect(reasons(snapshotOf(), [...CHECKS, check(2028, []), check(2026, [], "S")])).toEqual({ "2028": "new", "S:2026": "new" });
  });

  it("(구분, 연도)마다 마지막으로 받은 지 7일이 지나면 다시 받는다", () => {
    const previous = snapshotOf({
      refreshedAt: "2026-12-01T19:00:00.000Z",
      pairRefreshedAt: {
        "2026": "2026-12-01T19:00:00.000Z",
        "2027": "2026-12-07T19:00:00.000Z",
      },
    });
    expect(reasons(previous, CHECKS)).toEqual({ "2026": "interval-elapsed" });
  });

  it("pairKey: 국가기술자격은 예전 키 그대로", () => {
    expect(pairKey("T", 2026)).toBe("2026");
    expect(pairKey("S", 2026)).toBe("S:2026");
  });
});

describe("holdSuddenEmpty: 일정이 있던 목록이 갑자기 비면", () => {
  const previous = snapshotOf();
  const emptied = [check(2026, items2026), check(2027, [])];

  it(`${EMPTY_HOLD_DAYS}일 동안은 예전 지문으로 두고 다시 받지 않는다`, () => {
    const { checks, emptySince } = holdSuddenEmpty(previous, emptied, NOW);
    expect(checks[1]).toMatchObject({ isHeldEmpty: true, digest: digestOf(items2027) });
    expect(emptySince).toEqual({ "2027": NOW.toISOString() });
    expect(refreshPlan(previous, checks, NOW).has("2027")).toBe(false);
  });

  it("다음 날에도 비어 있으면 처음 빈 시각을 이어 간다", () => {
    const since = "2026-12-07T19:00:00.000Z";
    const { checks, emptySince } = holdSuddenEmpty(snapshotOf({ emptySince: { "2027": since } }), emptied, NOW);
    expect(checks[1].isHeldEmpty).toBe(true);
    expect(emptySince).toEqual({ "2027": since });
  });

  it(`${EMPTY_HOLD_DAYS}일 내내 비어 있으면 실제로 빠진 것으로 보고 반영한다`, () => {
    const since = new Date(NOW.getTime() - EMPTY_HOLD_DAYS * 86_400_000).toISOString();
    const { checks, emptySince } = holdSuddenEmpty(snapshotOf({ emptySince: { "2027": since } }), emptied, NOW);
    expect(checks[1]).toEqual(check(2027, []));
    expect(emptySince).toEqual({});
    expect(refreshPlan(previous, checks, NOW).get("2027")).toBe("schedule-changed");
  });

  it("목록이 다시 들어오면 기록을 지운다", () => {
    const { checks, emptySince } = holdSuddenEmpty(snapshotOf({ emptySince: { "2027": NOW.toISOString() } }), CHECKS, NOW);
    expect(checks).toEqual(CHECKS);
    expect(emptySince).toEqual({});
  });

  it("원래 비어 있던 해(공고 전)는 그대로 둔다", () => {
    const { checks } = holdSuddenEmpty(snapshotOf({ yearDigests: { "2026": digestOf(items2026), "2027": digestOf([]) } }), emptied, NOW);
    expect(checks[1].isHeldEmpty).toBeUndefined();
  });

  it("유지하는 동안 다른 해를 전체 갱신해도 그 해 일정은 지우지 않는다", async () => {
    const withRounds = snapshotOf({ schedules: { "0752": { "2027": { rounds: electricalRounds } } } });
    const { checks } = holdSuddenEmpty(withRounds, [check(2026, items2026), check(2027, [])], NOW);
    const { snapshot } = await runFullRefresh({ previous: withRounds, checks, plan: new Map([["2026", "forced"]]), fetchers: fakeFetchers(), now: NOW, maxExamCalls: 100 });
    expect(snapshot.schedules["0752"]["2027"].rounds).toEqual(electricalRounds);
    expect(snapshot.yearDigests["2027"]).toBe(digestOf(items2027));
  });

  it("직렬화하면 기록이 남는다", () => {
    const snapshot = snapshotOf({ emptySince: { "2027": NOW.toISOString() } });
    expect(parseSnapshot(serializeSnapshot(snapshot)).emptySince).toEqual({ "2027": NOW.toISOString() });
  });
});

describe("announcedGrades", () => {
  it("description에서 공고된 등급을 모은다", () => {
    expect([...announcedGrades(items2027)]).toEqual(["기술사"]);
    expect(announcedGrades(items2026)).toEqual(new Set(["기능사", "기술사", "기사", "기능장"]));
  });
});

describe("runFullRefresh", () => {
  it("공고된 등급의 종목만 조회한다 (2027년은 기술사만)", async () => {
    const fetchers = fakeFetchers();
    const { snapshot, report } = await runFullRefresh({
      previous: null,
      checks: CHECKS,
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });

    // 2026: 3종목 모두, 2027: 가스기술사만
    expect(report.examCalls).toBe(4);
    expect(fetchers.examRounds).toHaveBeenCalledWith(2027, "0752", "T");
    expect(fetchers.examRounds).not.toHaveBeenCalledWith(2027, "1150");
    expect(snapshot.schedules["1150"]["2027"]).toEqual({ rounds: [] });
    expect(snapshot.schedules["1150"]["2026"].rounds).toEqual(electricalRounds);
    expect(snapshot.refreshedAt).toBe(NOW.toISOString());
  });

  it("산업기사는 '기사' 공고로 조회 대상이 된다", async () => {
    const fetchers = fakeFetchers();
    await runFullRefresh({
      previous: null,
      checks: CHECKS,
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });
    expect(fetchers.examRounds).toHaveBeenCalledWith(2026, "2140", "T");
  });

  it("종목 조회가 실패하면 예전 데이터와 그 받은 시각을 유지한다", async () => {
    const fetchers = fakeFetchers({
      examRounds: vi.fn(async () => Promise.reject(new Error("500"))),
    });
    const previous = snapshotOf();
    const { snapshot, report } = await runFullRefresh({
      previous,
      checks: CHECKS,
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });

    expect(snapshot.schedules["1150"]["2026"]).toEqual({
      rounds: electricalRounds,
      fetchedAt: previous.refreshedAt,
    });
    expect(report.failed).toContain("전기기사(1150) 2026");
  });

  it("조회가 실패했는데 예전 데이터도 없으면 unavailable", async () => {
    const fetchers = fakeFetchers({
      examRounds: vi.fn(async () => Promise.reject(new Error("500"))),
    });
    const { snapshot } = await runFullRefresh({
      previous: null,
      checks: CHECKS,
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });
    expect(snapshot.schedules["2140"]["2026"]).toEqual({
      rounds: [],
      unavailable: true,
    });
  });

  it("호출 한도를 넘으면 우선순위가 낮은 종목은 예전 데이터를 유지한다", async () => {
    const fetchers = fakeFetchers();
    const { report } = await runFullRefresh({
      previous: snapshotOf(),
      checks: CHECKS,
      fetchers,
      now: NOW,
      maxExamCalls: 1,
      priorityNames: ["전기산업기사"],
    });
    expect(fetchers.examRounds).toHaveBeenCalledTimes(1);
    expect(fetchers.examRounds).toHaveBeenCalledWith(2026, "2140", "T");
    expect(report.skippedByBudget).toContain("전기기사(1150) 2026");
  });

  it("연도 목록 조회에 실패한 연도는 종목 조회 없이 예전 데이터 유지", async () => {
    const fetchers = fakeFetchers();
    const previous = snapshotOf();
    const { snapshot } = await runFullRefresh({
      previous,
      checks: [check(2026, null), check(2027, items2027)],
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });
    expect(fetchers.examRounds).not.toHaveBeenCalledWith(2026, expect.anything());
    expect(snapshot.schedules["1150"]["2026"].rounds).toEqual(electricalRounds);
    expect(snapshot.yearDigests["2026"]).toBe(previous.yearDigests["2026"]);
  });

  it("계획에 없는 연도는 조회하지 않고 예전 데이터 유지", async () => {
    const fetchers = fakeFetchers();
    const filled = { "2026": { rounds: [] }, "2027": { rounds: [] } };
    const previous = snapshotOf({
      schedules: {
        "1150": {
          "2026": { rounds: electricalRounds },
          "2027": { rounds: [] },
        },
        "2140": filled,
        "0752": filled,
      },
    });
    const plan = new Map([["2027", "schedule-changed" as const]]);
    const { snapshot } = await runFullRefresh({
      previous,
      checks: CHECKS,
      plan,
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });
    expect(fetchers.examRounds).not.toHaveBeenCalledWith(2026, expect.anything(), expect.anything());
    expect(snapshot.schedules["1150"]["2026"]).toEqual({
      rounds: electricalRounds,
    });
    expect(snapshot.pairRefreshedAt).toEqual({
      "2026": previous.refreshedAt,
      "2027": NOW.toISOString(),
    });
  });

  it("국가전문자격은 목록이 비어 있지 않으면 종목마다 S로 조회한다", async () => {
    const TAX: Qualification = {
      jmCd: "9641",
      name: "세무사",
      slug: "세무사",
      grade: "전문자격",
      field: "세무사",
      subField: "",
    };
    const fetchers = fakeFetchers({
      qualifications: vi.fn(async () => [ELECTRICAL, TAX]),
    });
    const sItems = parseScheduleJson(readFixture("schd-2026-S.json")).items;
    const { snapshot } = await runFullRefresh({
      previous: null,
      checks: [check(2026, items2026), check(2026, sItems, "S"), check(2027, [], "S")],
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });
    expect(fetchers.examRounds).toHaveBeenCalledWith(2026, "9641", "S");
    expect(fetchers.examRounds).not.toHaveBeenCalledWith(2026, "1150", "S");
    expect(snapshot.schedules["9641"]["2027"]).toEqual({ rounds: [] });
    expect(snapshot.yearDigests).toHaveProperty("S:2026");
  });

  it("한도로 밀린 종목은 다음 실행에 먼저 받는다", async () => {
    const previous = snapshotOf({
      schedules: {
        "1150": { "2026": { rounds: electricalRounds } },
        "2140": { "2026": { rounds: [] } },
        "0752": {
          "2026": { rounds: [], fetchedAt: "2026-12-01T00:00:00.000Z" },
        },
      },
    });
    const fetchers = fakeFetchers();
    await runFullRefresh({
      previous,
      checks: [CHECKS[0]],
      fetchers,
      now: NOW,
      maxExamCalls: 1,
    });
    expect(fetchers.examRounds).toHaveBeenCalledWith(2026, "0752", "T");
  });

  it("종목 목록 조회 실패로 새 구분의 종목이 없으면 그 구분은 갱신했다고 기록하지 않는다", async () => {
    const fetchers = fakeFetchers({ qualifications: vi.fn(async () => Promise.reject(new Error("down"))) });
    const previous = snapshotOf();
    const sItems = parseScheduleJson(readFixture("schd-2026-S.json")).items;
    const checks = [...CHECKS, check(2026, sItems, "S")];
    const { snapshot, report } = await runFullRefresh({ previous, checks, plan: refreshPlan(previous, checks, NOW), fetchers, now: NOW, maxExamCalls: 100 });

    expect(report.usedPreviousQualifications).toBe(true);
    expect(snapshot.yearDigests["S:2026"]).toBe("");
    expect(refreshPlan(snapshot, checks, NOW).get("S:2026")).toBe("schedule-changed");
  });

  it("종목 목록 조회가 실패하면 예전 목록을 쓴다", async () => {
    const fetchers = fakeFetchers({
      qualifications: vi.fn(async () => Promise.reject(new Error("down"))),
    });
    const { snapshot } = await runFullRefresh({
      previous: snapshotOf(),
      checks: CHECKS,
      fetchers,
      now: NOW,
      maxExamCalls: 100,
    });
    expect(snapshot.qualifications).toEqual(QUALIFICATIONS);
  });
});

describe("지난해 보관", () => {
  it("archivedYears: 확인 대상 바로 앞 해 중 예전 스냅샷에 있던 해만", () => {
    expect(archivedYears(snapshotOf({ years: [2026, 2027] }), [2027, 2028])).toEqual([2026]);
    expect(archivedYears(snapshotOf({ years: [2025, 2026, 2027] }), [2027, 2028])).toEqual([2026]);
    expect(archivedYears(snapshotOf({ years: [2026, 2027] }), [2026, 2027])).toEqual([]);
    expect(archivedYears(null, [2027, 2028])).toEqual([]);
  });

  it("해가 바뀌면 지난해 일정을 API 호출 없이 예전 스냅샷에서 옮긴다 (지문·갱신 시각 포함)", async () => {
    const fetchers = fakeFetchers({ yearItems: vi.fn(async () => items2027) });
    const previous = snapshotOf({ pairRefreshedAt: { "2026": "2026-12-01T00:00:00.000Z", "2027": "2026-12-01T00:00:00.000Z" } });
    const { snapshot } = await runFullRefresh({
      previous,
      checks: [check(2027, items2027), check(2028, items2027)],
      fetchers,
      now: new Date("2027-01-01T19:00:00Z"),
      maxExamCalls: 100,
    });
    expect(snapshot.years).toEqual([2026, 2027, 2028]);
    expect(snapshot.schedules["1150"]["2026"]).toEqual({ rounds: electricalRounds });
    expect(fetchers.examRounds).not.toHaveBeenCalledWith(2026, expect.anything(), expect.anything());
    expect(snapshot.yearDigests["2026"]).toBe(previous.yearDigests["2026"]);
    expect(snapshot.pairRefreshedAt?.["2026"]).toBe("2026-12-01T00:00:00.000Z");
  });

  it("2년 전 해는 보관하지 않는다", async () => {
    const previous = snapshotOf({ years: [2026, 2027, 2028], schedules: { "1150": { "2026": { rounds: electricalRounds } } } });
    const { snapshot } = await runFullRefresh({
      previous,
      checks: [check(2028, items2027), check(2029, items2027)],
      fetchers: fakeFetchers({ yearItems: vi.fn(async () => items2027) }),
      now: new Date("2028-01-01T19:00:00Z"),
      maxExamCalls: 100,
    });
    expect(snapshot.years).toEqual([2027, 2028, 2029]);
    expect(snapshot.schedules["1150"]?.["2026"]).toBeUndefined();
  });
});

describe("확인 시각 (checkedAt)", () => {
  it("모든 연도 목록을 받아 와야 확인 완료", () => {
    expect(isCheckComplete(CHECKS)).toBe(true);
    expect(isCheckComplete([check(2026, items2026), check(2027, null)])).toBe(false);
  });

  it("변경이 없을 때는 데이터는 그대로, 확인 시각만 바꾼다", () => {
    const previous = snapshotOf();
    const checked = markChecked(previous, NOW);
    expect(checked).toEqual({ ...previous, checkedAt: NOW.toISOString() });
    expect(lastCheckedAt(checked)).toBe(NOW.toISOString());
  });

  it("기록이 없는 예전 스냅샷은 전체 갱신 시각을 확인 시각으로 본다", () => {
    expect(lastCheckedAt(snapshotOf())).toBe("2026-12-05T19:00:00.000Z");
  });

  it("전체 갱신은 확인에 성공했을 때만 확인 시각을 새로 쓴다", async () => {
    const ok = await runFullRefresh({
      previous: null,
      checks: CHECKS,
      fetchers: fakeFetchers(),
      now: NOW,
      maxExamCalls: 100,
    });
    expect(ok.snapshot.checkedAt).toBe(NOW.toISOString());

    const previous = snapshotOf({ checkedAt: "2026-12-04T19:00:00.000Z" });
    const partial = await runFullRefresh({ previous, checks: [check(2026, items2026), check(2027, null)], fetchers: fakeFetchers(), now: NOW, maxExamCalls: 100 });
    expect(partial.snapshot.checkedAt).toBe("2026-12-04T19:00:00.000Z");
  });
});

describe("serializeSnapshot", () => {
  it("직렬화 후 다시 읽으면 같다", () => {
    const snapshot = snapshotOf({
      schedules: {
        "1150": {
          "2026": { rounds: electricalRounds, fetchedAt: "x" },
          "2027": { rounds: [], unavailable: true },
        },
      },
    });
    expect(parseSnapshot(serializeSnapshot(snapshot))).toEqual(snapshot);
    const checked = snapshotOf({ checkedAt: "2026-12-06T19:00:00.000Z" });
    expect(parseSnapshot(serializeSnapshot(checked))).toEqual(checked);
  });

  it("회차는 한 줄에 하나씩 쓴다 (작은 diff)", () => {
    const text = serializeSnapshot(snapshotOf());
    const roundLines = text.split("\n").filter((line) => line.includes('"description"'));
    expect(roundLines).toHaveLength(electricalRounds.length);
  });

  it("다른 버전은 거부한다", () => {
    expect(() => parseSnapshot('{"version": 99}')).toThrow(/버전/);
  });
});
