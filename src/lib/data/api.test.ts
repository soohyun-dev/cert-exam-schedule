import { describe, expect, it, vi } from "vitest";
import { readFixture } from "@/test/fixtures";
import type { FetchLike } from "../http/fetchText";
import { createRateLimiter } from "../http/rateLimiter";
import { fetchScheduleItems, oldest, resolveApiKey } from "./api";
import { ApiError } from "./errors";

const noLimit = createRateLimiter({ maxConcurrent: 10, minIntervalMs: 0 });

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
    const pages = [readFixture("schd-2026-T-p1.json"), readFixture("schd-2026-T-p2.json")];
    const urls: string[] = [];
    const fetch = vi.fn<FetchLike>(async (url) => {
      urls.push(url);
      return new Response(pages[urls.length - 1]);
    });

    const { data } = await fetchScheduleItems({ year: 2026 }, { apiKey: "ab%2Fcd%3D%3D", fetch, limiter: noLimit });

    expect(data).toHaveLength(74);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(urls[0]).toContain("serviceKey=ab%2Fcd%3D%3D");
    expect(urls[0]).toContain("numOfRows=50");
    expect(urls[1]).toContain("pageNo=2");
  });

  it("종목코드를 넘기면 jmCd 파라미터를 붙인다", async () => {
    const fetch = vi.fn<FetchLike>(async () => new Response(readFixture("schd-2026-T-jm1150.json")));

    const { data } = await fetchScheduleItems({ year: 2026, jmCd: "1150" }, { apiKey: "k", fetch, limiter: noLimit });

    expect(data).toHaveLength(6);
    expect(fetch.mock.calls[0][0]).toContain("jmCd=1150");
  });
});

describe("oldest", () => {
  it("가장 이른 시각을 고른다", () => {
    expect(oldest(["2026-12-08T02:00:00.000Z", "2026-12-08T01:00:00.000Z"])).toBe("2026-12-08T01:00:00.000Z");
  });
});
