import { XMLParser } from "fast-xml-parser";
import { throwIfGatewayError, throwIfNotOk } from "../data/errors";
import { toArray } from "../utils/array";
import type { YearCounts } from "./types";

/**
 * 종목별 연도별 필기/실기현황(InquiryStatSVC/getEventYearPiList, getEventYearSiList) item.
 * 접미사 1~5는 기준년도~4년 전, 6은 그 이전 전체 누계라 쓰지 않는다 (docs/API.md).
 */
type Bucket = 1 | 2 | 3 | 4 | 5;
type RawStatItem = { jmnm?: string } & Partial<Record<`ilrcnt${Bucket}` | `ilecnt${Bucket}` | `ilpcnt${Bucket}`, string>>;

interface StatResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: RawStatItem | RawStatItem[] } | "" };
  };
}

const YEAR_BUCKETS: Bucket[] = [1, 2, 3, 4, 5];
const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

const toCount = (value: string | undefined) => Number(value ?? 0) || 0;

/** 통계 XML → 기준년도부터 과거 순서의 연도별 인원. 빈 응답이면 null */
export function parseStatXml(xml: string, baseYear: number): YearCounts[] | null {
  const doc = xmlParser.parse(xml) as StatResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);

  const items = doc.response?.body?.items;
  const [item] = items && typeof items === "object" ? toArray(items.item) : [];
  if (!item) return null;

  return YEAR_BUCKETS.map((bucket) => ({
    year: baseYear - (bucket - 1),
    received: toCount(item[`ilrcnt${bucket}`]),
    examinees: toCount(item[`ilecnt${bucket}`]),
    passed: toCount(item[`ilpcnt${bucket}`]),
  }));
}
