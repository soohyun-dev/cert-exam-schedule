import { parseAgeXml } from "../acquisitions/acquisitions";
import { parseSiteXml, type SiteRow } from "../sites/sites";
import { parseResidenceXml } from "../regions/regions";
import { parseDisqualificationXml, type Disqualifications } from "./disqualifications";
import { fetchText, type FetchLike } from "../http/fetchText";
import { createRateLimiter, type RateLimiter } from "../http/rateLimiter";
import { parseStatXml } from "../stats/parse";
import type { ExamKind, YearCounts } from "../stats/types";
import { ApiError } from "./errors";
import { parseQualificationListXml } from "./qualifications";
import { normalizeRoundsOf, parseScheduleJson, type RawScheduleItem } from "./schedule";
import type { ExamRound, Qualification, QualificationCategory } from "./types";

const SCHEDULE_URL = "https://apis.data.go.kr/B490007/qualExamSchd/getQualExamSchdList";
const QUALIFICATION_LIST_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryListNationalQualifcationSVC/getList";
const DISQUALIFICATION_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryJmcdInfoSVC/getDisqList";
const EXAM_AREA_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryExamAreaSVC/getList";
/** 시험장소 지사코드 00(본부)~24 (API 명세) */
export const EXAM_AREA_BRANCH_CODES = Array.from({ length: 25 }, (_, index) => String(index).padStart(2, "0"));
/** 시험장소 API는 numOfRows를 무시하고 지사 전체를 주지만 필수 파라미터라 넉넉히 넣는다 */
const EXAM_AREA_ROWS = 5000;
const QUAL_INFO_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryInformationTradeNTQSVC/getList";
const AGE_ACQUISITION_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryStatisYearSVC/getAgeQualYearList";
/** 연령별 취득현황 한 페이지 행 수 (1,000까지 받음, 실측) */
export const AGE_ACQUISITION_PAGE_SIZE = 1000;
const RESIDENCE_URL = "http://openapi.q-net.or.kr/api/service/rest/InquiryExameeAbdSVC/getList";
/** 거주지별 접수 API가 받는 한 페이지 최대 행 수 (실측 1,000행까지 옴) */
export const RESIDENCE_PAGE_SIZE = 1000;
const STAT_URLS: Record<ExamKind, string> = {
  written: "http://openapi.q-net.or.kr/api/service/rest/InquiryStatSVC/getEventYearPiList",
  practical: "http://openapi.q-net.or.kr/api/service/rest/InquiryStatSVC/getEventYearSiList",
};

/** 시험일정 API 한 페이지 최대 건수 (넘으면 resultCode 930) */
const PAGE_SIZE = 50;
/** 페이지 수 상한 (무한 루프 방지) */
const MAX_PAGES = 40;

/**
 * 시험일정 API는 분당 30회 제한(X-RateLimit-Limit: 30, 약 1분 뒤 해제)이라
 * 프로세스 전체에서 2초 간격(분당 30회)으로 보낸다.
 */
const sharedLimiter = createRateLimiter({
  maxConcurrent: 2,
  minIntervalMs: 2_000,
});

export interface ApiOptions {
  apiKey?: string;
  fetch?: FetchLike;
  /** Next.js fetch 캐시 옵션 등 */
  init?: RequestInit;
  limiter?: RateLimiter;
  retryDelayScale?: number;
}

export interface Fetched<T> {
  data: T;
  /** 가장 오래된 응답 시각 (ISO) */
  fetchedAt: string;
}

/**
 * 포털은 Encoding/Decoding 두 형태의 키를 준다. 어느 쪽이 들어와도
 * 원본(Decoding) 키로 되돌린 뒤 URLSearchParams가 한 번만 인코딩하게 한다.
 */
export function resolveApiKey(raw: string | undefined = process.env.DATA_GO_KR_API_KEY): string {
  const key = raw?.trim();
  if (!key) throw new ApiError("DATA_GO_KR_API_KEY 환경변수가 설정되지 않았습니다.");
  const isUrlEncoded = /%[0-9A-Fa-f]{2}/.test(key);
  if (!isUrlEncoded) return key;
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
}

function get(url: string, options: ApiOptions) {
  return fetchText(url, {
    fetch: options.fetch ?? fetch,
    init: options.init,
    limiter: options.limiter ?? sharedLimiter,
    retryDelayScale: options.retryDelayScale,
  });
}

/** 연도(+종목)의 시험일정 원본 행을 모든 페이지에 걸쳐 가져온다. */
export async function fetchScheduleItems(
  params: { year: number; jmCd?: string; category?: QualificationCategory },
  options: ApiOptions = {},
): Promise<Fetched<RawScheduleItem[]>> {
  const serviceKey = resolveApiKey(options.apiKey);
  const items: RawScheduleItem[] = [];
  const fetchedTimes: string[] = [];

  for (let pageNo = 1; pageNo <= MAX_PAGES; pageNo++) {
    const query = new URLSearchParams({
      serviceKey,
      numOfRows: String(PAGE_SIZE),
      pageNo: String(pageNo),
      dataFormat: "json",
      implYy: String(params.year),
      qualgbCd: params.category ?? "T",
    });
    if (params.jmCd) query.set("jmCd", params.jmCd);

    const { text, fetchedAt } = await get(`${SCHEDULE_URL}?${query}`, options);
    const page = parseScheduleJson(text);
    items.push(...page.items);
    fetchedTimes.push(fetchedAt);

    const isLastPage = page.items.length === 0 || items.length >= page.totalCount;
    if (isLastPage) break;
  }
  return { data: items, fetchedAt: oldest(fetchedTimes) };
}

export async function fetchExamRounds(
  params: { year: number; jmCd: string; category?: QualificationCategory },
  options: ApiOptions = {},
): Promise<Fetched<ExamRound[]>> {
  const { data, fetchedAt } = await fetchScheduleItems(params, options);
  return { data: normalizeRoundsOf(params.category ?? "T", data), fetchedAt };
}

export async function fetchQualifications(options: ApiOptions = {}): Promise<Fetched<Qualification[]>> {
  const query = new URLSearchParams({
    serviceKey: resolveApiKey(options.apiKey),
  });
  const { text, fetchedAt } = await get(`${QUALIFICATION_LIST_URL}?${query}`, options);
  return { data: parseQualificationListXml(text), fetchedAt };
}

/** 종목의 필기 또는 실기 연도별 인원 (기준년도부터 5년). 빈 응답이면 null */
export async function fetchExamStats(
  params: { kind: ExamKind; jmCd: string; baseYear: number },
  options: ApiOptions = {},
): Promise<YearCounts[] | null> {
  const query = new URLSearchParams({
    serviceKey: resolveApiKey(options.apiKey),
    baseYY: String(params.baseYear),
    jmCd: params.jmCd,
  });
  const { text } = await get(`${STAT_URLS[params.kind]}?${query}`, options);
  return parseStatXml(text, params.baseYear);
}

/** 국가자격 종목 결격사유 전체 (요청 한 번에 전 종목이 온다: 페이지 크기를 무시함, docs/API.md) */
export async function fetchDisqualifications(options: ApiOptions = {}): Promise<Fetched<Disqualifications>> {
  const query = new URLSearchParams({ serviceKey: resolveApiKey(options.apiKey) });
  const { text, fetchedAt } = await get(`${DISQUALIFICATION_URL}?${query}`, options);
  return { data: parseDisqualificationXml(text), fetchedAt };
}

/** 거주지별 접수자 한 페이지 (기준년도·등급코드) */
export async function fetchResidencePage(params: { baseYear: number; gradeCode: string; pageNo: number }, options: ApiOptions = {}) {
  const query = new URLSearchParams({
    serviceKey: resolveApiKey(options.apiKey),
    baseYY: String(params.baseYear),
    grdCd: params.gradeCode,
    numOfRows: String(RESIDENCE_PAGE_SIZE),
    pageNo: String(params.pageNo),
  });
  const { text } = await get(`${RESIDENCE_URL}?${query}`, options);
  return parseResidenceXml(text);
}

/** 지사 하나의 시험장소 전체 (파라미터 이름이 대문자 ServiceKey) */
export async function fetchExamAreas(branchCode: string, options: ApiOptions = {}): Promise<SiteRow[]> {
  const query = new URLSearchParams({ ServiceKey: resolveApiKey(options.apiKey), brchCd: branchCode, numOfRows: String(EXAM_AREA_ROWS), pageNo: "1" });
  const { text } = await get(`${EXAM_AREA_URL}?${query}`, options);
  return parseSiteXml(text);
}

/** 종목 하나의 자격정보 원문 XML (출제경향·출제기준·취득방법 등) */
export async function fetchQualInfoXml(jmCd: string, options: ApiOptions = {}): Promise<string> {
  const query = new URLSearchParams({ serviceKey: resolveApiKey(options.apiKey), jmCd });
  const { text } = await get(`${QUAL_INFO_URL}?${query}`, options);
  return text;
}

/** 연령별 취득현황 한 페이지 (기준년도) */
export async function fetchAgeAcquisitionPage(params: { baseYear: number; pageNo: number }, options: ApiOptions = {}) {
  const query = new URLSearchParams({
    serviceKey: resolveApiKey(options.apiKey),
    baseYY: String(params.baseYear),
    numOfRows: String(AGE_ACQUISITION_PAGE_SIZE),
    pageNo: String(params.pageNo),
  });
  const { text } = await get(`${AGE_ACQUISITION_URL}?${query}`, options);
  return parseAgeXml(text);
}

export function oldest(isoTimes: string[]): string {
  return [...isoTimes].sort()[0] ?? new Date().toISOString();
}
