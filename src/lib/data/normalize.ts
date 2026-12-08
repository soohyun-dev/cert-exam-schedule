import { XMLParser } from "fast-xml-parser";
import type { ExamRound, Grade, IsoDate, Period, Qualification } from "./types";

/* ---------- 원본 응답 타입 (fixtures/ 실제 응답 기준) ---------- */

/** 국가자격 시험일정 조회 (B490007/qualExamSchd/getQualExamSchdList) item */
export interface RawScheduleItem {
  implYy: string;
  implSeq: number | string;
  qualgbCd: string;
  qualgbNm: string;
  description: string;
  docRegStartDt: string;
  docRegEndDt: string;
  docExamStartDt: string;
  docExamEndDt: string;
  docPassDt: string;
  pracRegStartDt: string;
  pracRegEndDt: string;
  pracExamStartDt: string;
  pracExamEndDt: string;
  pracPassDt: string;
}

export interface RawSchedulePage {
  items: RawScheduleItem[];
  totalCount: number;
  pageNo: number;
  numOfRows: number;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* ---------- 날짜 ---------- */

/** 'YYYYMMDD' → 'YYYY-MM-DD'. 빈 값이나 형식이 틀리면 null */
export function parseYmd(value: unknown): IsoDate | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
  if (!m) return null;
  const [, y, mo, d] = m;
  const month = Number(mo);
  const day = Number(d);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${y}-${mo}-${d}`;
}

/** 시작·종료가 모두 있어야 기간. 한쪽만 있으면 그 날 하루짜리로 본다. */
export function parsePeriod(start: unknown, end: unknown): Period | null {
  const s = parseYmd(start);
  const e = parseYmd(end);
  if (s && e) return s <= e ? { start: s, end: e } : { start: e, end: s };
  if (s) return { start: s, end: s };
  if (e) return { start: e, end: e };
  return null;
}

/* ---------- 시험일정 ---------- */

/** 시험일정 API JSON 응답을 검사하고 item 목록을 꺼낸다. */
export function parseSchedulePage(json: unknown): RawSchedulePage {
  const root = json as {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: unknown; totalCount?: number; pageNo?: number; numOfRows?: number };
    OpenAPI_ServiceResponse?: { cmmMsgHeader?: { errMsg?: string; returnAuthMsg?: string; returnReasonCode?: string } };
  };
  if (root?.OpenAPI_ServiceResponse) {
    const h = root.OpenAPI_ServiceResponse.cmmMsgHeader;
    throw new ApiError(`${h?.errMsg ?? "OpenAPI error"}: ${h?.returnAuthMsg ?? ""}`.trim(), h?.returnReasonCode);
  }
  const code = root?.header?.resultCode;
  if (code !== "00") {
    throw new ApiError(root?.header?.resultMsg ?? "알 수 없는 응답", code);
  }
  const rawItems = root.body?.items;
  // 결과가 1건이거나 0건일 때 형태가 달라질 수 있어 방어적으로 처리
  const items: RawScheduleItem[] = Array.isArray(rawItems)
    ? rawItems
    : rawItems && typeof rawItems === "object" && "item" in rawItems
      ? toArray((rawItems as { item: RawScheduleItem | RawScheduleItem[] }).item)
      : [];
  return {
    items,
    totalCount: Number(root.body?.totalCount ?? items.length),
    pageNo: Number(root.body?.pageNo ?? 1),
    numOfRows: Number(root.body?.numOfRows ?? items.length),
  };
}

/**
 * 원본 행을 회차 단위로 묶는다.
 * 실제 응답에서 같은 (연도, 회차)가 필기 원서접수 기간만 다른 2행으로 온다:
 * 이른 기간 = 정기 접수, 늦은 기간 = 추가(빈자리) 접수로 본다.
 */
export function normalizeRounds(items: RawScheduleItem[]): ExamRound[] {
  const groups = new Map<string, RawScheduleItem[]>();
  for (const item of items) {
    const key = `${item.implYy}-${item.implSeq}`;
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }

  const rounds: ExamRound[] = [];
  for (const rows of groups.values()) {
    const sorted = [...rows].sort((a, b) =>
      (parseYmd(a.docRegStartDt) ?? "9999").localeCompare(parseYmd(b.docRegStartDt) ?? "9999"),
    );
    const [main, extra] = sorted;
    const writtenReg = parsePeriod(main.docRegStartDt, main.docRegEndDt);
    let writtenRegExtra = extra ? parsePeriod(extra.docRegStartDt, extra.docRegEndDt) : null;
    if (writtenReg && writtenRegExtra && writtenReg.start === writtenRegExtra.start && writtenReg.end === writtenRegExtra.end) {
      writtenRegExtra = null; // 완전히 같은 중복 행
    }
    rounds.push({
      year: Number(main.implYy),
      round: Number(main.implSeq),
      description: String(main.description ?? "").trim(),
      writtenReg,
      writtenRegExtra,
      writtenExam: parsePeriod(main.docExamStartDt, main.docExamEndDt),
      writtenPass: parseYmd(main.docPassDt),
      practicalReg: parsePeriod(main.pracRegStartDt, main.pracRegEndDt),
      practicalExam: parsePeriod(main.pracExamStartDt, main.pracExamEndDt),
      finalPass: parseYmd(main.pracPassDt),
    });
  }

  return rounds.sort((a, b) => a.year - b.year || firstDate(a).localeCompare(firstDate(b)) || a.round - b.round);
}

/** 회차의 가장 이른 날짜 (정렬용) */
function firstDate(r: ExamRound): string {
  return r.writtenReg?.start ?? r.writtenExam?.start ?? r.practicalReg?.start ?? r.practicalExam?.start ?? "9999";
}

/* ---------- 종목 목록 ---------- */

/** 등급: API의 seriesnm은 기사·산업기사를 모두 "기사"로 준다 → 종목명으로 구분 */
export function toGrade(seriesName: string, name: string): Grade | null {
  switch (seriesName.trim()) {
    case "기술사":
      return "기술사";
    case "기능장":
      return "기능장";
    case "기사":
      return name.includes("산업기사") ? "산업기사" : "기사";
    case "기능사":
      return "기능사";
    default:
      return null;
  }
}

/** 한글 종목명 기반 URL slug. 예: "소방설비기사(전기분야)" → "소방설비기사-전기분야" */
export function toSlug(name: string): string {
  return name
    .trim()
    .replace(/[()\[\]·・/\\,.&]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

interface RawJmItem {
  jmcd: string;
  jmfldnm: string;
  qualgbcd: string;
  seriesnm: string;
  obligfldnm?: string;
  mdobligfldnm?: string;
}

/** 국가자격 종목 목록 정보 XML → 국가기술자격(T) 종목만 */
export function parseQualificationListXml(xml: string): Qualification[] {
  const doc = xmlParser.parse(xml) as {
    response?: { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: { item?: RawJmItem | RawJmItem[] } | "" } };
    OpenAPI_ServiceResponse?: { cmmMsgHeader?: { errMsg?: string; returnAuthMsg?: string; returnReasonCode?: string } };
  };
  if (doc.OpenAPI_ServiceResponse) {
    const h = doc.OpenAPI_ServiceResponse.cmmMsgHeader;
    throw new ApiError(`${h?.errMsg ?? "OpenAPI error"}: ${h?.returnAuthMsg ?? ""}`.trim(), h?.returnReasonCode);
  }
  const header = doc.response?.header;
  if (header?.resultCode !== "00") {
    throw new ApiError(header?.resultMsg ?? "알 수 없는 응답", header?.resultCode);
  }
  const items = doc.response?.body?.items;
  const list = items && typeof items === "object" ? toArray(items.item) : [];

  const result: Qualification[] = [];
  for (const it of list) {
    if (it.qualgbcd !== "T") continue;
    const name = String(it.jmfldnm).trim();
    const grade = toGrade(String(it.seriesnm), name);
    if (!grade) continue;
    result.push({
      jmCd: String(it.jmcd).padStart(4, "0"),
      name,
      slug: toSlug(name),
      grade,
      field: String(it.obligfldnm ?? "").trim(),
      subField: String(it.mdobligfldnm ?? "").trim(),
    });
  }
  return result;
}

function toArray<T>(v: T | T[] | undefined | null): T[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : [v];
}
