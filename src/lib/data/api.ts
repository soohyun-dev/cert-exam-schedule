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

async function getText(url: string, opts: ApiOptions): Promise<string> {
  const f = opts.fetch ?? fetch;
  const res = await f(url, opts.init);
  if (!res.ok) throw new ApiError(`HTTP ${res.status}`, String(res.status));
  return res.text();
}

/** 연도(+종목)의 시험일정 원본 행을 모든 페이지에 걸쳐 가져온다. */
export async function fetchScheduleItems(
  params: { year: number; jmCd?: string; qualgbCd?: string },
  opts: ApiOptions = {},
): Promise<RawScheduleItem[]> {
  const key = resolveApiKey(opts.apiKey);
  const all: RawScheduleItem[] = [];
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
    const text = await getText(`${SCHEDULE_URL}?${q}`, opts);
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
  return all;
}

export async function fetchExamRounds(
  params: { year: number; jmCd: string },
  opts: ApiOptions = {},
): Promise<ExamRound[]> {
  return normalizeRounds(await fetchScheduleItems(params, opts));
}

export async function fetchQualifications(opts: ApiOptions = {}): Promise<Qualification[]> {
  const key = resolveApiKey(opts.apiKey);
  const q = new URLSearchParams({ serviceKey: key });
  return parseQualificationListXml(await getText(`${QUAL_LIST_URL}?${q}`, opts));
}
