import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../data/errors";
import { fetchText, type FetchLike } from "./fetchText";
import { createRateLimiter } from "./rateLimiter";

const URL = "https://example.test/api";

function callFetchText(fetch: FetchLike) {
  return fetchText(URL, { fetch, limiter: createRateLimiter({ maxConcurrent: 2, minIntervalMs: 0 }), retryDelayScale: 0 });
}

/** 정해 둔 응답을 차례로 돌려주는 fetch. 문자열이면 200 본문, 숫자면 그 상태 코드 */
function sequenceFetch(...responses: (string | number | Error)[]) {
  let call = 0;
  return vi.fn<FetchLike>(async () => {
    const next = responses[Math.min(call++, responses.length - 1)];
    if (next instanceof Error) throw next;
    return typeof next === "number" ? new Response("", { status: next }) : new Response(next);
  });
}

describe("fetchText 재시도", () => {
  it("일시적 네트워크 오류는 재시도로 회복한다", async () => {
    const fetch = sequenceFetch(new TypeError("fetch failed"), "ok");
    await expect(callFetchText(fetch)).resolves.toMatchObject({ text: "ok" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("5xx가 계속되면 2번 재시도 후 ApiError", async () => {
    const fetch = sequenceFetch(500);
    await expect(callFetchText(fetch)).rejects.toThrow(ApiError);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("429는 기다렸다가 재시도한다", async () => {
    const fetch = sequenceFetch(429, 429, "ok");
    await expect(callFetchText(fetch)).resolves.toMatchObject({ text: "ok" });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("429가 계속되면 3번 재시도 후 ApiError(429)", async () => {
    const fetch = sequenceFetch(429);
    await expect(callFetchText(fetch)).rejects.toMatchObject({ name: "ApiError", code: "429" });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("응답이 없으면 제한 시간에 끊고 재시도한다", async () => {
    let call = 0;
    // 첫 요청은 abort될 때까지 응답하지 않는다
    const fetch = vi.fn<FetchLike>((_url, init) => {
      if (call++ > 0) return Promise.resolve(new Response("ok"));
      return new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)));
    });
    const result = await fetchText(URL, {
      fetch,
      limiter: createRateLimiter({ maxConcurrent: 2, minIntervalMs: 0 }),
      retryDelayScale: 0,
      timeoutMs: 10,
    });
    expect(result.text).toBe("ok");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("그 밖의 4xx는 재시도하지 않는다", async () => {
    const fetch = sequenceFetch(401);
    await expect(callFetchText(fetch)).rejects.toThrow(ApiError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("fetchText fetchedAt", () => {
  it("응답 Date 헤더를 쓴다", async () => {
    const fetch = vi.fn<FetchLike>(async () => new Response("ok", { headers: { date: "Tue, 08 Dec 2026 02:00:00 GMT" } }));
    await expect(callFetchText(fetch)).resolves.toMatchObject({ fetchedAt: "2026-12-08T02:00:00.000Z" });
  });
});
