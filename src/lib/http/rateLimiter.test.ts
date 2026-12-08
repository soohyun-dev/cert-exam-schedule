import { describe, expect, it } from "vitest";
import { createRateLimiter, sleep } from "./rateLimiter";

describe("createRateLimiter", () => {
  it("동시 실행 수를 제한한다", async () => {
    const limiter = createRateLimiter({ maxConcurrent: 2, minIntervalMs: 0 });
    let inFlight = 0;
    let peak = 0;
    const task = async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await sleep(5);
      inFlight--;
    };

    await Promise.all(Array.from({ length: 6 }, () => limiter.run(task)));

    expect(peak).toBe(2);
  });

  it("작업 시작 간격을 지킨다", async () => {
    const limiter = createRateLimiter({ maxConcurrent: 3, minIntervalMs: 30 });
    const startedAt: number[] = [];

    await Promise.all(Array.from({ length: 3 }, () => limiter.run(async () => void startedAt.push(Date.now()))));

    expect(startedAt[1] - startedAt[0]).toBeGreaterThanOrEqual(25);
    expect(startedAt[2] - startedAt[1]).toBeGreaterThanOrEqual(25);
  });

  it("작업이 실패해도 슬롯을 반납한다", async () => {
    const limiter = createRateLimiter({ maxConcurrent: 1, minIntervalMs: 0 });
    await expect(limiter.run(() => Promise.reject(new Error("x")))).rejects.toThrow("x");
    await expect(limiter.run(async () => "ok")).resolves.toBe("ok");
  });
});
