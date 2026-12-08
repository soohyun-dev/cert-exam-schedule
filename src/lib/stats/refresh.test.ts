import { describe, expect, it, vi } from "vitest";
import type { Qualification } from "../data/types";
import { detectTargetYear, pendingQualifications, runStatsRefresh, type StatsFetcher } from "./refresh";
import type { StatsSnapshot, YearCounts } from "./types";

const q = (jmCd: string, name: string): Qualification => ({ jmCd, name, slug: name, grade: "기사", field: "", subField: "" });
const QUALIFICATIONS = [q("1", "가기사"), q("2", "나기사"), q("3", "다기사")];
const NOW = new Date("2026-12-09T05:00:00+09:00");
const series = (year: number): YearCounts[] => [{ year, received: 10, examinees: 8, passed: 4 }];
const okFetcher: StatsFetcher = async (_kind, _jmCd, year) => series(year);

const snapshotWith = (overrides: Partial<StatsSnapshot>): StatsSnapshot => ({
  version: 1,
  refreshedAt: "2026-12-01T00:00:00Z",
  targetYear: 2025,
  displayYear: 2025,
  items: {},
  ...overrides,
});

describe("detectTargetYear", () => {
  it("작년 데이터를 이미 다 모았으면 호출하지 않는다", async () => {
    const fetchStats = vi.fn(okFetcher);
    expect(await detectTargetYear(snapshotWith({ displayYear: 2025 }), 2026, fetchStats)).toBe(2025);
    expect(fetchStats).not.toHaveBeenCalled();
  });

  it("연초에 작년 집계가 없으면 재작년", async () => {
    const fetchStats: StatsFetcher = async (_kind, _jmCd, year) => (year === 2026 ? null : series(year));
    expect(await detectTargetYear(null, 2027, fetchStats)).toBe(2025);
  });

  it("재작년을 이미 보여주는 중이면 작년만 확인", async () => {
    const fetchStats = vi.fn<StatsFetcher>(async () => null);
    expect(await detectTargetYear(snapshotWith({ displayYear: 2025 }), 2027, fetchStats)).toBe(2025);
    expect(fetchStats).toHaveBeenCalledTimes(1);
  });
});

describe("pendingQualifications", () => {
  it("기준년도로 받지 않은 종목만, 인기 종목 먼저", () => {
    const previous = snapshotWith({ items: { "1": { baseYear: 2025, written: null, practical: null, fetchedAt: "" } } });
    expect(pendingQualifications(previous, QUALIFICATIONS, 2025, ["다기사"]).map((x) => x.name)).toEqual(["다기사", "나기사"]);
  });
});

describe("runStatsRefresh", () => {
  it("다 받으면 displayYear를 기준년도로", async () => {
    const { snapshot, report } = await runStatsRefresh({
      previous: null,
      qualifications: QUALIFICATIONS,
      targetYear: 2025,
      fetchStats: okFetcher,
      now: NOW,
      maxCalls: 100,
    });
    expect(report).toEqual({ calls: 6, fetched: 3, failed: [], remaining: 0 });
    expect(snapshot.displayYear).toBe(2025);
    expect(snapshot.items["1"].written).toEqual(series(2025));
  });

  it("호출 상한에 걸리면 남기고, 다음 실행에서 이어 받는다", async () => {
    const first = await runStatsRefresh({ previous: null, qualifications: QUALIFICATIONS, targetYear: 2025, fetchStats: okFetcher, now: NOW, maxCalls: 4 });
    expect(first.report).toMatchObject({ fetched: 2, remaining: 1 });
    expect(first.snapshot.displayYear).toBeNull();

    const second = await runStatsRefresh({ previous: first.snapshot, qualifications: QUALIFICATIONS, targetYear: 2025, fetchStats: okFetcher, now: NOW, maxCalls: 4 });
    expect(second.report).toMatchObject({ calls: 2, fetched: 1, remaining: 0 });
    expect(second.snapshot.displayYear).toBe(2025);
  });

  it("새 기준년도 수집 중엔 예전 해를 계속 보여주고, 실패한 종목은 예전 데이터 유지", async () => {
    const previous = snapshotWith({
      displayYear: 2025,
      items: Object.fromEntries(QUALIFICATIONS.map((x) => [x.jmCd, { baseYear: 2025, written: series(2025), practical: null, fetchedAt: "old" }])),
    });
    const flaky: StatsFetcher = async (_kind, jmCd, year) => {
      if (jmCd === "2") throw new Error("timeout");
      return series(year);
    };
    const { snapshot, report } = await runStatsRefresh({ previous, qualifications: QUALIFICATIONS, targetYear: 2026, fetchStats: flaky, now: NOW, maxCalls: 100 });
    expect(report.failed).toEqual(["나기사"]);
    expect(snapshot.displayYear).toBe(2025);
    expect(snapshot.items["2"]).toMatchObject({ baseYear: 2025, fetchedAt: "old" });
    expect(snapshot.items["1"].baseYear).toBe(2026);
  });

  it("빈 응답(신설 종목)도 받은 것으로 친다", async () => {
    const { snapshot } = await runStatsRefresh({ previous: null, qualifications: QUALIFICATIONS, targetYear: 2025, fetchStats: async () => null, now: NOW, maxCalls: 100 });
    expect(snapshot.displayYear).toBe(2025);
    expect(snapshot.items["3"]).toMatchObject({ written: null, practical: null });
  });
});
