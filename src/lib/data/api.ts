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

const RETRY_DELAYS_MS = [500, 1500];

interface FetchedText {
  text: string;
  /** 응답의 Date 헤더(데이터 캐시에서 나와도 원래 받은 시각). 없으면 지금 */
  fetchedAt: string;
}

/** 네트워크 오류·5xx는 최대 2번 재시도한다. 4xx와 API 오류 코드는 재시도하지 않는다. */
async function getText(url: string, opts: ApiOptions): Promise<FetchedText> {
  const f = opts.fetch ?? fetch;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await f(url, opts.init);
      if (!res.ok) {
        const err = new ApiError(`HTTP ${res.status}`, String(res.status));
        if (res.status < 500) throw Object.assign(err, { noRetry: true });
        throw err;
      }
      const date = res.headers.get("date");
      const parsed = date ? new Date(date) : null;
      const fetchedAt = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
      return { text: await res.text(), fetchedAt };
    } catch (e) {
      const delay = RETRY_DELAYS_MS[attempt];
      if ((e as { noRetry?: boolean }).noRetry || delay === undefined) throw e;
      await new Promise((r) => setTimeout(r, opts.retryDelayScale === 0 ? 0 : delay * (opts.retryDelayScale ?? 1)));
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
