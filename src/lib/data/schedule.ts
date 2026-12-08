import { toArray } from "../utils/array";
import { ApiError, throwIfGatewayError, throwIfNotOk } from "./errors";
import type { ExamRound } from "./types";
import { parsePeriod, parseYmd } from "./ymd";

/** 국가자격 시험일정 조회 (B490007/qualExamSchd/getQualExamSchdList) item. fixtures/ 실제 응답 기준 */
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
}

interface ScheduleResponse {
  header?: { resultCode?: string; resultMsg?: string };
  body?: { items?: RawScheduleItem[] | { item?: RawScheduleItem | RawScheduleItem[] } | ""; totalCount?: number };
}

/** 응답 본문(JSON 문자열)을 검사하고 item 목록을 꺼낸다. */
export function parseScheduleJson(text: string): RawSchedulePage {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError(`JSON이 아닌 응답: ${text.slice(0, 120)}`);
  }
  return parseSchedulePage(json);
}

export function parseSchedulePage(json: unknown): RawSchedulePage {
  throwIfGatewayError(json);
  const response = json as ScheduleResponse;
  throwIfNotOk(response.header);

  const items = extractItems(response.body?.items);
  return { items, totalCount: Number(response.body?.totalCount ?? items.length) };
}

/** 결과가 0~1건일 때 형태가 달라질 수 있어 방어적으로 꺼낸다. */
function extractItems(raw: NonNullable<ScheduleResponse["body"]>["items"]): RawScheduleItem[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") return toArray(raw.item);
  return [];
}

/**
 * 원본 행을 회차 단위로 묶는다.
 * 같은 (연도, 회차)가 필기 원서접수 기간만 다른 2행으로 오며,
 * 이른 기간은 정기 접수, 늦은 기간은 추가(빈자리) 접수로 본다.
 */
export function normalizeRounds(items: RawScheduleItem[]): ExamRound[] {
  return groupByRound(items).map(toExamRound).sort(compareRounds);
}

function groupByRound(items: RawScheduleItem[]): RawScheduleItem[][] {
  const groups = new Map<string, RawScheduleItem[]>();
  for (const item of items) {
    const key = `${item.implYy}-${item.implSeq}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()];
}

const NO_DATE = "9999-12-31";

function toExamRound(rows: RawScheduleItem[]): ExamRound {
  const [main, extra] = [...rows].sort((a, b) =>
    (parseYmd(a.docRegStartDt) ?? NO_DATE).localeCompare(parseYmd(b.docRegStartDt) ?? NO_DATE),
  );
  const writtenReg = parsePeriod(main.docRegStartDt, main.docRegEndDt);
  const extraReg = extra ? parsePeriod(extra.docRegStartDt, extra.docRegEndDt) : null;
  const isDuplicate = writtenReg && extraReg && writtenReg.start === extraReg.start && writtenReg.end === extraReg.end;

  return {
    year: Number(main.implYy),
    round: Number(main.implSeq),
    description: String(main.description ?? "").trim(),
    writtenReg,
    writtenRegExtra: isDuplicate ? null : extraReg,
    writtenExam: parsePeriod(main.docExamStartDt, main.docExamEndDt),
    writtenPass: parseYmd(main.docPassDt),
    practicalReg: parsePeriod(main.pracRegStartDt, main.pracRegEndDt),
    practicalExam: parsePeriod(main.pracExamStartDt, main.pracExamEndDt),
    finalPass: parseYmd(main.pracPassDt),
  };
}

/** 연도 → 첫 일정 날짜 → 회차 순 */
function compareRounds(a: ExamRound, b: ExamRound): number {
  return a.year - b.year || firstDateOf(a).localeCompare(firstDateOf(b)) || a.round - b.round;
}

function firstDateOf(r: ExamRound): string {
  return r.writtenReg?.start ?? r.writtenExam?.start ?? r.practicalReg?.start ?? r.practicalExam?.start ?? NO_DATE;
}
