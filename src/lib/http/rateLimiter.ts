export interface RateLimiter {
  run<T>(task: () => Promise<T>): Promise<T>;
}

export interface RateLimiterOptions {
  /** 동시에 실행할 작업 수 */
  maxConcurrent: number;
  /** 작업 시작 사이 최소 간격(ms) */
  minIntervalMs: number;
}

/** 동시 실행 수와 시작 간격을 함께 제한한다. */
export function createRateLimiter({ maxConcurrent, minIntervalMs }: RateLimiterOptions): RateLimiter {
  let active = 0;
  let nextStartAt = 0;
  const queue: (() => void)[] = [];

  const acquireSlot = async () => {
    if (active >= maxConcurrent) await new Promise<void>((resolve) => queue.push(resolve));
    active++;
  };

  const releaseSlot = () => {
    active--;
    queue.shift()?.();
  };

  const waitForInterval = async () => {
    if (minIntervalMs <= 0) return;
    const now = Date.now();
    const startAt = Math.max(now, nextStartAt);
    nextStartAt = startAt + minIntervalMs;
    if (startAt > now) await sleep(startAt - now);
  };

  return {
    async run(task) {
      await acquireSlot();
      try {
        await waitForInterval();
        return await task();
      } finally {
        releaseSlot();
      }
    },
  };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
