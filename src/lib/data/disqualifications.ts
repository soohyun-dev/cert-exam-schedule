import { XMLParser } from "fast-xml-parser";
import { toArray } from "../utils/array";
import { throwIfGatewayError, throwIfNotOk } from "./errors";

/*
 * 국가자격 종목 결격사유 (InquiryJmcdInfoSVC/getDisqList, docs/API.md).
 * 국가전문자격 종목만 오고, 종목은 이름(jmNm)으로만 구분된다(종목코드 없음).
 */

interface RawDisqualification {
  disqRsn?: string;
  jmNm?: string;
  seq?: string;
}

interface DisqualificationResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: RawDisqualification | RawDisqualification[] } | "" };
  };
}

/** 종목명 → 결격사유 (순번 순) */
export type Disqualifications = Record<string, string[]>;

export interface DisqualificationsSnapshot {
  version: 1;
  fetchedAt: string;
  items: Disqualifications;
}

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

export function parseDisqualificationXml(xml: string): Disqualifications {
  const doc = xmlParser.parse(xml) as DisqualificationResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);

  const items = doc.response?.body?.items;
  const rows = items && typeof items === "object" ? toArray(items.item) : [];
  const grouped = new Map<string, { seq: number; reason: string }[]>();
  for (const row of rows) {
    const name = row.jmNm?.trim();
    const reason = row.disqRsn?.trim();
    if (!name || !reason) continue;
    grouped.set(name, [...(grouped.get(name) ?? []), { seq: Number(row.seq) || 0, reason }]);
  }
  return Object.fromEntries([...grouped].map(([name, list]) => [name, list.sort((a, b) => a.seq - b.seq).map((item) => item.reason)]));
}

export function parseDisqualificationsSnapshot(text: string): DisqualificationsSnapshot {
  const parsed = JSON.parse(text) as DisqualificationsSnapshot;
  if (parsed.version !== 1 || typeof parsed.items !== "object") throw new Error("결격사유 파일 형식이 다릅니다");
  return parsed;
}

export function serializeDisqualificationsSnapshot(snapshot: DisqualificationsSnapshot): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`;
}

/** 내용이 같은지 (받은 시각은 빼고 비교: 바뀌지 않았으면 커밋하지 않으려고) */
export const isSameDisqualifications = (a: Disqualifications, b: Disqualifications) => JSON.stringify(a) === JSON.stringify(b);
