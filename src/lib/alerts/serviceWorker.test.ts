import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * public/sw.js의 앱 알림 확인을 실제 코드 그대로 돌려 본다(가짜 저장소·가짜 fetch·가짜 알림).
 * 오늘(서울) 날짜의 알림만, 구독한 회차 것만, 한 번만 띄우는지 확인.
 */
const SOURCE = readFileSync("public/sw.js", "utf8");

type Handler = (event: { data?: unknown; tag?: string; waitUntil(promise: Promise<unknown>): void }) => void;

function loadServiceWorker(alertsBySlug: Record<string, unknown[]>, subscriptions: unknown[]) {
  const handlers: Record<string, Handler> = {};
  const store = new Map<string, Map<string, string>>();
  const caches = {
    open: async (name: string) => {
      const cache = store.get(name) ?? new Map<string, string>();
      store.set(name, cache);
      return {
        match: async (key: string) => (cache.has(key) ? new Response(cache.get(key)) : undefined),
        put: async (key: string, response: Response) => void cache.set(key, await response.text()),
      };
    },
  };
  const showNotification = vi.fn(async () => {});
  const fetch = vi.fn(async (url: string) => {
    const slug = decodeURIComponent(url.split("/").pop()!);
    return new Response(JSON.stringify(alertsBySlug[slug] ?? []));
  });
  const self = {
    addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
    registration: { showNotification },
    location: { origin: "https://exammoa.kr" },
  };
  runInNewContext(SOURCE, { self, caches, fetch, Response, URL, Intl, Date, Set, JSON, encodeURIComponent, console });
  const seed = caches.open("exammoa-alerts").then((cache) => cache.put("/__alerts/subscriptions", new Response(JSON.stringify(subscriptions))));

  const check = async () => {
    await seed;
    let pending: Promise<unknown> = Promise.resolve();
    handlers.message({ data: { type: "check-alerts" }, waitUntil: (promise) => (pending = promise) });
    await pending;
  };
  return { check, showNotification };
}

const alert = (key: string, date: string, roundKey: string, message: string) => ({ key, date, roundKey, message });

describe("서비스 워커 앱 알림", () => {
  afterEach(() => vi.useRealTimers());

  it("오늘(서울) 알림 중 구독한 회차 것만, 같은 알림은 한 번만", async () => {
    // 서울 2027-01-11 오전 9시 = UTC 00시
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-11T00:00:00Z"));
    const { check, showNotification } = loadServiceWorker(
      {
        정보처리기사: [
          alert("a", "2027-01-11", "2027-1", "내일 정보처리기사 필기 원서접수 시작"),
          alert("b", "2027-01-11", "2027-2", "다른 회차"),
          alert("c", "2027-01-12", "2027-1", "내일 알림"),
        ],
      },
      [{ slug: "정보처리기사", name: "정보처리기사", roundKey: "2027-1" }],
    );

    await check();
    expect(showNotification).toHaveBeenCalledTimes(1);
    expect(showNotification).toHaveBeenCalledWith("시험모아", expect.objectContaining({ body: "내일 정보처리기사 필기 원서접수 시작", tag: "a" }));

    await check();
    expect(showNotification).toHaveBeenCalledTimes(1);
  });

  it("공고 전 구독(회차 없음)은 그 종목의 모든 회차 알림", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-11T00:00:00Z"));
    const { check, showNotification } = loadServiceWorker(
      { 세무사: [alert("x", "2027-01-11", "2027-64", "오늘 세무사 1차 원서접수 마감")] },
      [{ slug: "세무사", name: "세무사", roundKey: null }],
    );
    await check();
    expect(showNotification).toHaveBeenCalledTimes(1);
  });
});
