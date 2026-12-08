import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fetchScheduleItems, resolveApiKey } from "./api";
import { ApiError } from "./normalize";

const fixture = (name: string) => readFileSync(path.join(__dirname, "../../../fixtures", name), "utf8");

describe("resolveApiKey", () => {
  it("Encoding 키를 원본 키로 되돌린다", () => {
    expect(resolveApiKey("ab%2Fcd%2Bef%3D%3D")).toBe("ab/cd+ef==");
  });
  it("Decoding 키는 그대로 둔다", () => {
    expect(resolveApiKey("ab/cd+ef==")).toBe("ab/cd+ef==");
  });
  it("키가 없으면 ApiError", () => {
    expect(() => resolveApiKey("")).toThrow(ApiError);
  });
});

describe("fetchScheduleItems", () => {
  it("totalCount까지 페이지를 이어 받고, 키는 한 번만 인코딩된다", async () => {
    const pages = [fixture("schd-2026-T-p1.json"), fixture("schd-2026-T-p2.json")];
    const urls: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      urls.push(url);
      return new Response(pages[urls.length - 1]);
    });
    const { items } = await fetchScheduleItems({ year: 2026 }, { apiKey: "ab%2Fcd%3D%3D", fetch: fetchMock });
    expect(items).toHaveLength(74);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(urls[0]).toContain("serviceKey=ab%2Fcd%3D%3D");
    expect(urls[0]).toContain("numOfRows=50");
    expect(urls[1]).toContain("pageNo=2");
  });

  it("5xx가 계속되면 2번 재시도 후 ApiError", async () => {
    const fetchMock = vi.fn(async () => new Response("err", { status: 500 }));
    await expect(fetchScheduleItems({ year: 2026 }, { apiKey: "k", fetch: fetchMock, retryDelayScale: 0 })).rejects.toThrow(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("일시적 네트워크 오류는 재시도로 회복한다", async () => {
    let n = 0;
    const fetchMock = vi.fn(async () => {
      if (n++ === 0) throw new TypeError("fetch failed");
      return new Response(fixture("schd-2026-T-jm1150.json"));
    });
    const { items } = await fetchScheduleItems({ year: 2026, jmCd: "1150" }, { apiKey: "k", fetch: fetchMock, retryDelayScale: 0 });
    expect(items).toHaveLength(6);
  });

  it("429는 기다렸다가 재시도한다", async () => {
    let n = 0;
    const fetchMock = vi.fn(async () =>
      n++ < 2 ? new Response("", { status: 429 }) : new Response(fixture("schd-2026-T-jm1150.json")),
    );
    const { items } = await fetchScheduleItems({ year: 2026, jmCd: "1150" }, { apiKey: "k", fetch: fetchMock, retryDelayScale: 0 });
    expect(items).toHaveLength(6);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("429가 계속되면 3번 재시도 후 ApiError(429)", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 429 }));
    await expect(
      fetchScheduleItems({ year: 2026 }, { apiKey: "k", fetch: fetchMock, retryDelayScale: 0 }),
    ).rejects.toMatchObject({ name: "ApiError", code: "429" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("동시 요청은 2개로 제한된다", async () => {
    let inFlight = 0;
    let peak = 0;
    const fetchMock = vi.fn(async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight--;
      return new Response(fixture("schd-2026-T-jm1150.json"));
    });
    await Promise.all(
      Array.from({ length: 6 }, () => fetchScheduleItems({ year: 2026, jmCd: "1150" }, { apiKey: "k", fetch: fetchMock })),
    );
    expect(peak).toBe(2);
  });

  it("요청 시작 간격을 지킨다", async () => {
    const starts: number[] = [];
    const fetchMock = vi.fn(async () => {
      starts.push(Date.now());
      return new Response(fixture("schd-2026-T-jm1150.json"));
    });
    await Promise.all(
      Array.from({ length: 3 }, () =>
        fetchScheduleItems({ year: 2026, jmCd: "1150" }, { apiKey: "k", fetch: fetchMock, minIntervalMs: 30 }),
      ),
    );
    expect(starts[1] - starts[0]).toBeGreaterThanOrEqual(25);
    expect(starts[2] - starts[1]).toBeGreaterThanOrEqual(25);
  });

  it("4xx는 재시도하지 않는다", async () => {
    const fetchMock = vi.fn(async () => new Response("bad", { status: 401 }));
    await expect(fetchScheduleItems({ year: 2026 }, { apiKey: "k", fetch: fetchMock, retryDelayScale: 0 })).rejects.toThrow(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fetchedAt은 응답 Date 헤더를 쓴다", async () => {
    const fetchMock = vi.fn(async () => new Response(fixture("schd-2026-T-jm1150.json"), { headers: { date: "Tue, 08 Dec 2026 02:00:00 GMT" } }));
    const { fetchedAt } = await fetchScheduleItems({ year: 2026, jmCd: "1150" }, { apiKey: "k", fetch: fetchMock });
    expect(fetchedAt).toBe("2026-12-08T02:00:00.000Z");
  });
});
