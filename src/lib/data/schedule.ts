import { PRACTICAL_ONLY_ROUND } from "../schedule/roundName";
import { toArray } from "../utils/array";
import { ApiError, throwIfGatewayError, throwIfNotOk } from "./errors";
import type { ExamRound, ExamStage, QualificationCategory } from "./types";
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
  body?: {
    items?: RawScheduleItem[] | { item?: RawScheduleItem | RawScheduleItem[] } | "";
    totalCount?: number;
  };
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
  return {
    items,
    totalCount: Number(response.body?.totalCount ?? items.length),
  };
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

/** 자격 구분에 맞는 정규화 */
export function normalizeRoundsOf(category: QualificationCategory, items: RawScheduleItem[]): ExamRound[] {
  return category === "S" ? normalizeProfessionalRounds(items) : normalizeRounds(items);
}

/**
 * 국가전문자격: 한 행이 한 단계(1차·2차·면접 등)이고, 단계 이름은 description 끝에만 있다.
 * 예: "전문자격 (2026년도 63회 1차)". 같은 (연도, 회차)의 행을 시험일 순으로 묶는다.
 */
export function normalizeProfessionalRounds(items: RawScheduleItem[]): ExamRound[] {
  return groupByRound(items).map(toProfessionalRound).sort(compareRounds);
}

const STAGE_LABEL = /회\s*([^)\s]+)\s*\)\s*$/;

function stageOf(row: RawScheduleItem): ExamStage {
  return {
    label: STAGE_LABEL.exec(String(row.description ?? ""))?.[1] ?? "시험",
    reg: parsePeriod(row.docRegStartDt, row.docRegEndDt),
    exam: parsePeriod(row.docExamStartDt, row.docExamEndDt),
    pass: parseYmd(row.docPassDt),
  };
}

const stageStart = (stage: ExamStage) => stage.exam?.start ?? stage.reg?.start ?? NO_DATE;

function toProfessionalRound(rows: RawScheduleItem[]): ExamRound {
  const seen = new Set<string>();
  const stages = rows
    .map(stageOf)
    // 같은 날 치르는 단계(공인중개사 1·2차 동시 시행 등)는 이름순(1차 → 2차)
    .sort((a, b) => stageStart(a).localeCompare(stageStart(b)) || a.label.localeCompare(b.label, "ko", { numeric: true }))
    .filter((stage) => !seen.has(stage.label) && seen.add(stage.label)); // 같은 단계가 두 번 오면 앞의 것
  const [first, second] = stages;
  const last = stages.at(-1);
  return {
    year: Number(rows[0].implYy),
    round: Number(rows[0].implSeq),
    description: String(rows[0].description ?? "")
      .replace(/\s+[^\s)]+\)\s*$/, ")")
      .trim(),
    // 필기/실기 필드에도 1·2단계를 채워 단계를 모르는 계산(정렬 등)이 그대로 동작하게
    writtenReg: first?.reg ?? null,
    writtenRegExtra: null,
    writtenExam: first?.exam ?? null,
    writtenPass: first?.pass ?? null,
    practicalReg: second?.reg ?? null,
    practicalExam: second?.exam ?? null,
    finalPass: stages.length > 1 ? (last?.pass ?? null) : null,
    stages,
  };
}

/**
 * 연도 → 정기 회차 먼저(실기 단독 회차는 맨 뒤) → 첫 일정 날짜 → 회차 순.
 * 실기 단독 회차는 일부 수험생만 보므로 정기 회차 사이에 끼우지 않는다(사용자 결정 2026-12-11).
 */
export function compareRounds(a: ExamRound, b: ExamRound): number {
  return a.year - b.year || Number(isPracticalOnly(a)) - Number(isPracticalOnly(b)) || firstDateOf(a).localeCompare(firstDateOf(b)) || a.round - b.round;
}

const isPracticalOnly = (round: ExamRound) => round.round === PRACTICAL_ONLY_ROUND;

function firstDateOf(r: ExamRound): string {
  return r.writtenReg?.start ?? r.writtenExam?.start ?? r.practicalReg?.start ?? r.practicalExam?.start ?? NO_DATE;
}
