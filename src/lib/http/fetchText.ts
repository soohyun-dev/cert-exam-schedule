import { ApiError } from "../data/errors";
import { sleep, type RateLimiter } from "./rateLimiter";

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface FetchTextOptions {
  fetch: FetchLike;
  init?: RequestInit;
  limiter: RateLimiter;
  /** 재시도 대기 배율. 테스트에서 0으로 대기를 없앤다. */
  retryDelayScale?: number;
  /** 요청 하나의 제한 시간. 테스트에서 줄인다 */
  timeoutMs?: number;
}

export interface FetchedText {
  text: string;
  /** 응답의 Date 헤더(데이터 캐시에서 나와도 원래 받은 시각). 없으면 지금 (ISO) */
  fetchedAt: string;
}

/** 요청 하나의 제한 시간. 응답 없이 연결만 붙잡힌 경우 Actions 작업 전체가 멈추지 않게 끊고 재시도한다 */
const REQUEST_TIMEOUT_MS = 20_000;
/** 네트워크 오류·타임아웃·5xx 재시도 대기 */
const SERVER_ERROR_DELAYS_MS = [500, 1_500];
/** 429(호출 한도 초과) 재시도 대기: 한도 창(약 1분)이 지나가도록 길게 */
const RATE_LIMIT_DELAYS_MS = [5_000, 20_000, 60_000];

class RetryableHttpError extends ApiError {
  constructor(
    public readonly status: number,
    public readonly retryAfterMs: number | null,
  ) {
    super(`HTTP ${status}`, String(status));
  }

  get isRateLimited() {
    return this.status === 429;
  }
}

/**
 * 텍스트 응답을 받는다. 재시도 규칙:
 * - 네트워크 오류·5xx: 최대 2번 (0.5s, 1.5s)
 * - 429: 최대 3번 (Retry-After, 없으면 5s·20s·60s)
 * - 그 밖의 4xx: 재시도하지 않음
 */
export async function fetchText(url: string, options: FetchTextOptions): Promise<FetchedText> {
  const scale = options.retryDelayScale ?? 1;
  const attempts = { serverError: 0, rateLimit: 0 };

  for (;;) {
    try {
      return await options.limiter.run(() => requestOnce(url, options));
    } catch (error) {
      const delay = nextRetryDelay(error, attempts);
      if (delay === null) throw toFinalError(error);
      await sleep(delay * scale);
    }
  }
}

async function requestOnce(url: string, { fetch, init, timeoutMs = REQUEST_TIMEOUT_MS }: FetchTextOptions): Promise<FetchedText> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  const res = await fetch(url, { ...init, signal });
  if (res.status === 429 || res.status >= 500) {
    throw new RetryableHttpError(res.status, parseRetryAfter(res.headers.get("retry-after")));
  }
  if (!res.ok) throw new ApiError(`HTTP ${res.status}`, String(res.status));
  return { text: await res.text(), fetchedAt: parseDateHeader(res.headers.get("date")) };
}

function nextRetryDelay(error: unknown, attempts: { serverError: number; rateLimit: number }): number | null {
  if (error instanceof RetryableHttpError && error.isRateLimited) {
    const fallback = RATE_LIMIT_DELAYS_MS[attempts.rateLimit++];
    if (fallback === undefined) return null;
    return error.retryAfterMs ?? fallback;
  }
  const isTimeout = error instanceof DOMException && error.name === "TimeoutError";
  const isTransient = error instanceof RetryableHttpError || error instanceof TypeError || isTimeout;
  if (!isTransient) return null;
  return SERVER_ERROR_DELAYS_MS[attempts.serverError++] ?? null;
}

/** 내부 재시도용 에러는 밖으로 내보낼 때 일반 ApiError로 바꾼다. */
function toFinalError(error: unknown): unknown {
  return error instanceof RetryableHttpError ? new ApiError(error.message, error.code) : error;
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return seconds * 1000;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, at - Date.now());
}

function parseDateHeader(value: string | null): string {
  const parsed = value ? new Date(value) : null;
  const isValid = parsed && !Number.isNaN(parsed.getTime());
  return (isValid ? parsed : new Date()).toISOString();
}
