import { XMLParser } from "fast-xml-parser";
import { throwIfGatewayError, throwIfNotOk } from "../data/errors";
import { toArray } from "../utils/array";

/*
 * 거주지별 국가기술자격 접수자 (InquiryExameeAbdSVC, docs/API.md).
 * 행 하나가 (시험명·차수, 종목명, 거주지, 접수지사)의 접수자 수다. 종목코드가 없어 종목명으로 맞추고,
 * 한 해의 모든 회차·지사를 거주지별로 더해 종목마다 한 줄로 보여 준다.
 */

/** 등급코드 (API 명세). 1급·2급(32·33)은 사이트 종목이 아니라 받지 않는다 */
export const RESIDENCE_GRADE_CODES = ["10", "20", "30", "31", "40"] as const;
/** 거주지를 모르는 행 */
const UNKNOWN_REGION = "미상";

interface RawResidenceRow {
  abdAddr?: string;
  jmFldNm?: string;
  recptCnt?: string;
}

interface ResidenceResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: RawResidenceRow | RawResidenceRow[] } | ""; totalCount?: string };
  };
}

export interface ResidenceRow {
  name: string;
  region: string;
  count: number;
}

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

export function parseResidenceXml(xml: string): { rows: ResidenceRow[]; totalCount: number } {
  const doc = xmlParser.parse(xml) as ResidenceResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);
  const body = doc.response?.body;
  const items = body?.items && typeof body.items === "object" ? toArray(body.items.item) : [];
  const rows = items.flatMap((row) => {
    const name = row.jmFldNm?.trim();
    const region = row.abdAddr?.trim();
    const count = Number(row.recptCnt);
    return name && region && Number.isFinite(count) ? [{ name, region, count }] : [];
  });
  return { rows, totalCount: Number(body?.totalCount) || 0 };
}

/** 종목 하나의 거주지별 접수자 (많은 순), 거주지 미상은 합계에만 */
export interface RegionCounts {
  total: number;
  regions: [region: string, count: number][];
}

export function aggregateByName(rows: ResidenceRow[]): Map<string, RegionCounts> {
  const byName = new Map<string, Map<string, number>>();
  for (const { name, region, count } of rows) {
    const regions = byName.get(name) ?? new Map<string, number>();
    regions.set(region, (regions.get(region) ?? 0) + count);
    byName.set(name, regions);
  }
  return new Map(
    [...byName].map(([name, regions]) => {
      const total = [...regions.values()].reduce((sum, count) => sum + count, 0);
      const known = [...regions].filter(([region]) => region !== UNKNOWN_REGION).sort((a, b) => b[1] - a[1]);
      return [name, { total, regions: known }];
    }),
  );
}

export interface RegionsSnapshot {
  version: 1;
  /** 집계한 해 (응시자 통계와 같은 해) */
  year: number;
  fetchedAt: string;
  /** 종목코드 → 거주지별 접수자 */
  items: Record<string, RegionCounts>;
}

export function parseRegionsSnapshot(text: string): RegionsSnapshot {
  const parsed = JSON.parse(text) as RegionsSnapshot;
  if (parsed.version !== 1 || typeof parsed.items !== "object") throw new Error("거주지별 접수 파일 형식이 다릅니다");
  return parsed;
}
