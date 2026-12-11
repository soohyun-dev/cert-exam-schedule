import { XMLParser } from "fast-xml-parser";
import { throwIfGatewayError, throwIfNotOk } from "../data/errors";
import { toArray } from "../utils/array";

/*
 * 국가기술자격 연령별 취득현황 (InquiryStatisYearSVC/getAgeQualYearList, docs/API.md).
 * 행 하나가 (기준년도, 종목, 취득 당시 연령대)이고, yy2AcquCnt~yy6AcquCnt가 기준년도 포함 최근 5년의 해별 취득자 수다
 * (yy6 = 기준년도, yy1 = 그 앞 누적). 명세에 없어 2024·2025 기준 응답을 비교해 확인했다(2026-12-11): 정보처리기사 2025 합계가
 * 실기 합격자 16,326명과 같고, 기능사는 과정평가형 등 다른 취득 경로가 더해져 합격자보다 조금 많다.
 * 사용자 결정(2026-12-11): 누적은 쓰지 않고 2020년 이후 취득자만 더한다.
 */

export const FIRST_ACQUISITION_YEAR = 2020;
/** 한 기준년도 응답이 담는 해 수 (yy2~yy6) */
export const YEARS_PER_BASE = 5;
/** 화면 연령대: 원본 5세 단위를 10년 단위로 묶음 */
export const AGE_GROUPS = ["10대", "20대", "30대", "40대", "50대", "60대 이상"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

const AGE_GROUP_BY_RAW: Record<string, AgeGroup> = {
  "19세이하": "10대",
  "20 ~ 24세": "20대",
  "25 ~ 29세": "20대",
  "30 ~ 34세": "30대",
  "35 ~ 39세": "30대",
  "40 ~ 44세": "40대",
  "45 ~ 49세": "40대",
  "50 ~ 54세": "50대",
  "55 ~ 59세": "50대",
  "60 ~ 64세": "60대 이상",
  "65세이상": "60대 이상",
};

interface RawAgeRow {
  ageGb?: string;
  jmCd?: string;
  statisYy?: string;
  [column: `yy${number}AcquCnt`]: string | undefined;
}

interface AgeResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: RawAgeRow | RawAgeRow[] } | ""; totalCount?: string };
  };
}

export interface AgeRow {
  jmCd: string;
  /** 묶은 연령대, 원본이 "미상"이면 null(합계에만) */
  ageGroup: AgeGroup | null;
  /** 해 → 그해 취득자 수 */
  byYear: Map<number, number>;
}

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

/** 기준년도 응답 → 행. yy2가 (기준년도 - 4)년, yy6이 기준년도 */
export function parseAgeXml(xml: string): { rows: AgeRow[]; totalCount: number } {
  const doc = xmlParser.parse(xml) as AgeResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);
  const body = doc.response?.body;
  const items = body?.items && typeof body.items === "object" ? toArray(body.items.item) : [];
  const rows = items.flatMap((row): AgeRow[] => {
    const baseYear = Number(row.statisYy);
    if (!row.jmCd || !Number.isInteger(baseYear)) return [];
    const byYear = new Map<number, number>();
    for (let offset = 0; offset < YEARS_PER_BASE; offset++) {
      const count = Number(row[`yy${6 - offset}AcquCnt`]);
      if (Number.isFinite(count)) byYear.set(baseYear - offset, count);
    }
    return [{ jmCd: row.jmCd, ageGroup: AGE_GROUP_BY_RAW[row.ageGb?.trim() ?? ""] ?? null, byYear }];
  });
  return { rows, totalCount: Number(body?.totalCount) || 0 };
}

/** 종목 하나의 취득자: 합계와 연령대별 */
export interface AcquisitionCounts {
  total: number;
  ages: Partial<Record<AgeGroup, number>>;
}

/** 정한 해들의 취득자를 종목·연령대별로 더한다 (같은 해가 두 기준년도에 있으면 한 번만 세게 years로 고른다) */
export function sumAcquisitions(rows: AgeRow[], years: number[]): Record<string, AcquisitionCounts> {
  const result: Record<string, AcquisitionCounts> = {};
  for (const row of rows) {
    const count = years.reduce((sum, year) => sum + (row.byYear.get(year) ?? 0), 0);
    if (count === 0) continue;
    const counts = (result[row.jmCd] ??= { total: 0, ages: {} });
    counts.total += count;
    if (row.ageGroup) counts.ages[row.ageGroup] = (counts.ages[row.ageGroup] ?? 0) + count;
  }
  return result;
}

/** 해마다 어느 기준년도 응답에서 읽을지: 최신 기준년도가 담는 5년은 그것으로, 그 앞은 (해 + 4)년 기준으로 */
export function baseYearOf(year: number, latestBase: number): number {
  return year > latestBase - YEARS_PER_BASE ? latestBase : year + YEARS_PER_BASE - 1;
}

export interface AcquisitionsSnapshot {
  version: 2;
  /** 더한 해 (2020 ~ 최신) */
  fromYear: number;
  toYear: number;
  fetchedAt: string;
  items: Record<string, AcquisitionCounts>;
}

export function parseAcquisitionsSnapshot(text: string): AcquisitionsSnapshot {
  const parsed = JSON.parse(text) as AcquisitionsSnapshot;
  if (parsed.version !== 2 || typeof parsed.items !== "object") throw new Error("취득자 파일 형식이 다릅니다");
  return parsed;
}
