import { ApiError, normalizeRounds, parseQualificationListXml, parseSchedulePage, type RawScheduleItem } from "./normalize";
import type { ExamRound, Qualification } from "./types";

const SCHEDULE_URL = "https://apis.data.go.kr/B490007/qualExamSchd/getQualExamSchdList";
const QUAL_LIST_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryListNationalQualifcationSVC/getList";
/** 시험일정 API는 한 페이지 최대 50건 (resultCode 930) */
const PAGE_SIZE = 50;

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface ApiOptions {
  apiKey?: string;
  fetch?: FetchLike;
  /** Next.js fetch 캐시 옵션 등 */
  init?: RequestInit;
  /** 테스트용: 재시도 대기 배율 (0이면 대기 없음) */
  retryDelayScale?: number;
  /** 요청 시작 간격(ms). 기본: 실제 fetch면 2000, fetch를 주입하면 0 */
  minIntervalMs?: number;
}

/**
 * 포털은 Encoding/Decoding 두 형태의 키를 준다. 어느 쪽이 들어와도
 * 원본(Decoding) 키로 되돌린 뒤 URLSearchParams가 한 번만 인코딩하게 한다.
 */
export function resolveApiKey(raw: string | undefined = process.env.DATA_GO_KR_API_KEY): string {
  const key = raw?.trim();
  if (!key) throw new ApiError("DATA_GO_KR_API_KEY 환경변수가 설정되지 않았습니다.");
  if (/%[0-9A-Fa-f]{2}/.test(key)) {
    try {
      return decodeURIComponent(key);
    } catch {
      return key;
    }
  }
  return key;
}

/** 네트워크 오류·5xx 재시도 대기 */
const RETRY_DELAYS_MS = [500, 1500];
/** 429(호출 한도 초과) 재시도 대기: 한도 창이 지나가도록 길게 */
const RATE_LIMIT_DELAYS_MS = [5_000, 20_000, 60_000];
/** 한 프로세스 안에서 동시에 보내는 요청 수 */
const MAX_CONCURRENT = 2;
/**
 * 요청 시작 간격. 시험일정 API는 분당 30회 제한(X-RateLimit-Limit: 30, 약 1분 뒤 해제)이라
 * 2초 간격(분당 30회)으로 맞춘다. 테스트에서는 ApiOptions.minIntervalMs로 끈다.
 */
const MIN_INTERVAL_MS = 2_000;

interface FetchedText {
  text: string;
  /** 응답의 Date 헤더(데이터 캐시에서 나와도 원래 받은 시각). 없으면 지금 */
  fetchedAt: string;
}

let active = 0;
const waiting: (() => void)[] = [];
let nextSlot = 0;

async function withLimit<T>(fn: () => Promise<T>, minIntervalMs: number): Promise<T> {
  if (active >= MAX_CONCURRENT) await new Promise<void>((r) => waiting.push(r));
  active++;
  if (minIntervalMs > 0) {
    const now = Date.now();
    const slot = Math.max(now, nextSlot);
    nextSlot = slot + minIntervalMs;
    if (slot > now) await new Promise((r) => setTimeout(r, slot - now));
  }
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

class RetryableError extends ApiError {
  constructor(
    message: string,
    code: string,
    public readonly retryAfterMs: number | null,
    public readonly rateLimited: boolean,
  ) {
    super(message, code);
  }
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const sec = Number(value);
  if (Number.isFinite(sec)) return sec * 1000;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, at - Date.now());
}

/**
 * 재시도 규칙:
 * - 네트워크 오류·5xx: 최대 2번 (0.5s, 1.5s)
 * - 429: 최대 3번 (Retry-After 또는 5s, 20s, 60s)
 * - 그 밖의 4xx와 API 오류 코드: 재시도하지 않음
 */
async function getText(url: string, opts: ApiOptions): Promise<FetchedText> {
  const f = opts.fetch ?? fetch;
  const scale = opts.retryDelayScale ?? 1;
  let errors = 0;
  let rateLimits = 0;
  for (;;) {
    try {
      return await withLimit(async () => {
        const res = await f(url, opts.init);
        if (!res.ok) {
          if (res.status === 429 || res.status >= 500) {
            throw new RetryableError(`HTTP ${res.status}`, String(res.status), parseRetryAfter(res.headers.get("retry-after")), res.status === 429);
          }
          throw new ApiError(`HTTP ${res.status}`, String(res.status));
        }
        const date = res.headers.get("date");
        const parsed = date ? new Date(date) : null;
        const fetchedAt = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
        return { text: await res.text(), fetchedAt };
      }, opts.minIntervalMs ?? (opts.fetch ? 0 : MIN_INTERVAL_MS));
    } catch (e) {
      let delay: number | undefined;
      if (e instanceof RetryableError && e.rateLimited) {
        delay = RATE_LIMIT_DELAYS_MS[rateLimits++];
        if (delay !== undefined && e.retryAfterMs !== null) delay = e.retryAfterMs;
      } else if (e instanceof RetryableError || e instanceof TypeError) {
        delay = RETRY_DELAYS_MS[errors++];
      }
      if (delay === undefined) throw e instanceof RetryableError ? new ApiError(e.message, e.code) : e;
      await new Promise((r) => setTimeout(r, delay * scale));
    }
  }
}

const older = (a: string | null, b: string) => (a === null || b < a ? b : a);

/** 연도(+종목)의 시험일정 원본 행을 모든 페이지에 걸쳐 가져온다. */
export async function fetchScheduleItems(
  params: { year: number; jmCd?: string; qualgbCd?: string },
  opts: ApiOptions = {},
): Promise<{ items: RawScheduleItem[]; fetchedAt: string }> {
  const key = resolveApiKey(opts.apiKey);
  const all: RawScheduleItem[] = [];
  let fetchedAt: string | null = null;
  for (let pageNo = 1; pageNo <= 40; pageNo++) {
    const q = new URLSearchParams({
      serviceKey: key,
      numOfRows: String(PAGE_SIZE),
      pageNo: String(pageNo),
      dataFormat: "json",
      implYy: String(params.year),
      qualgbCd: params.qualgbCd ?? "T",
    });
    if (params.jmCd) q.set("jmCd", params.jmCd);
    const res = await getText(`${SCHEDULE_URL}?${q}`, opts);
    const text = res.text;
    fetchedAt = older(fetchedAt, res.fetchedAt);
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new ApiError(`JSON이 아닌 응답: ${text.slice(0, 120)}`);
    }
    const page = parseSchedulePage(json);
    all.push(...page.items);
    if (page.items.length === 0 || all.length >= page.totalCount) break;
  }
  return { items: all, fetchedAt: fetchedAt ?? new Date().toISOString() };
}

export async function fetchExamRounds(
  params: { year: number; jmCd: string },
  opts: ApiOptions = {},
): Promise<{ rounds: ExamRound[]; fetchedAt: string }> {
  const { items, fetchedAt } = await fetchScheduleItems(params, opts);
  return { rounds: normalizeRounds(items), fetchedAt };
}

export async function fetchQualifications(opts: ApiOptions = {}): Promise<{ qualifications: Qualification[]; fetchedAt: string }> {
  const key = resolveApiKey(opts.apiKey);
  const q = new URLSearchParams({ serviceKey: key });
  const { text, fetchedAt } = await getText(`${QUAL_LIST_URL}?${q}`, opts);
  return { qualifications: parseQualificationListXml(text), fetchedAt };
}
