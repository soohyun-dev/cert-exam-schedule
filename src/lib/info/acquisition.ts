import { XMLParser } from "fast-xml-parser";
import { throwIfGatewayError, throwIfNotOk } from "../data/errors";
import { toArray } from "../utils/array";

/*
 * 국가자격 종목별 자격정보 (InquiryInformationTradeNTQSVC, docs/API.md).
 * 종목마다 "출제경향·출제기준·취득방법" 글을 주는데, 큐넷 화면의 HTML을 줄바꿈으로 펼친 글이라 표는 한 칸씩 흩어진다.
 * 국가기술자격 "취득방법"의 시험과목·검정방법·합격기준만 "- 필기 : …" 줄로 뽑고, 모양이 다르면 아무것도 보여 주지 않는다(추측 금지).
 */

const ACQUISITION_INFO = "취득방법";
const SECTION_TITLES = ["시험과목", "검정방법", "합격기준"] as const;
export type AcquisitionSection = (typeof SECTION_TITLES)[number];
/** 취득방법 글 뒤에 붙는 작업형 안전 안내(제목 없이 "안전등급(Safety Level)"부터 오기도 함)부터는 다른 내용이라 자른다 */
const TRAILING_BLOCK = /작업형 실기시험 기본정보|안전등급\s*\(\s*safety/i;

interface RawInfoItem {
  infogb?: string;
  contents?: string;
}

interface InfoResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: RawInfoItem | RawInfoItem[] } | "" };
  };
}

export interface StageLine {
  /** 필기 · 실기 · 면접 · 필기·면접 (원문 표기 그대로). 구분 없이 한 줄이면 빈 문자열(예: 필기만 있는 기술사, 실기만 있는 종목) */
  stage: string;
  text: string;
}

export type AcquisitionInfo = Partial<Record<AcquisitionSection, StageLine[]>> & {
  relatedMajors?: string;
  /** 원문에 과목·방법 변경 알림이 붙어 있음 (내용은 옮기지 않고 큐넷 확인으로 안내) */
  hasChangeNotice?: boolean;
};

/** "[2027 유기농업기사 필기과목 변경사항 알림]" 같은 알림 */
const CHANGE_NOTICE = /변경\s*(사항|안내|알림)/;
/** 원문에 두 번 인코딩돼 남는 HTML 문자 */
const LEFTOVER_ENTITIES: Record<string, string> = { "&middot;": "·", "&rarr;": "→", "&nbsp;": " ", "&lt;": "<", "&gt;": ">", "&amp;": "&" };
const decodeLeftovers = (text: string) => text.replace(/&(middot|rarr|nbsp|lt|gt|amp);/g, (entity) => LEFTOVER_ENTITIES[entity] ?? entity);

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: false, processEntities: true, htmlEntities: true });

/** 응답 → 정보 구분별 글 */
export function parseInfoXml(xml: string): Map<string, string> {
  const doc = xmlParser.parse(xml) as InfoResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);
  const items = doc.response?.body?.items;
  const rows = items && typeof items === "object" ? toArray(items.item) : [];
  return new Map(rows.flatMap((row) => (row.infogb && row.contents ? [[row.infogb.trim(), row.contents]] : [])));
}

/** 필기·실기 같은 단계 표기 (원문 그대로) */
const STAGE_NAMES = "필기·면접|필기·실기|필기|실기|면접";

/** 한 줄에 몰아 쓴 글(기술사 일부)을 항목·단계마다 줄을 나눈다: "③ 시험과목 - 필기 : … ④ 검정방법 - 필기 : … - 면접 : …" */
const splitInlineItems = (text: string) =>
  text
    .replace(/\s*([①-⑳])/g, "\n$1")
    .replace(/(시험과목|검정방법|합격기준)\s*-/g, "$1\n-")
    .replace(new RegExp(`\\s+-\\s*(${STAGE_NAMES})\\s*:`, "g"), "\n- $1 :");

const normalizeLines = (text: string) =>
  splitInlineItems(text)
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

/** 제목 앞 번호: "3." 또는 "③" */
const NUMBERING = "(?:\\d+\\.|[①-⑳])?\\s*";
/** "3. 검정방법" · "③ 검정방법" · "검정방법 :" 처럼 번호·콜론이 섞여도 제목 줄로. "검정방법 :작업형(…)"처럼 같은 줄에 값이 오기도 함 */
function sectionOf(line: string): { title: AcquisitionSection; inline: string | null } | null {
  for (const title of SECTION_TITLES) {
    const match = line.match(new RegExp(`^${NUMBERING}${title}\\s*(?::\\s*(.*))?$`));
    if (match) return { title, inline: match[1]?.trim() || null };
  }
  return null;
}

/** "- 필기 : …" (콜론이 빠진 "- 필기 1. …"도 있음), 구분 없는 "- …" */
const STAGE_LINE = new RegExp(`^-\\s*(?:(${STAGE_NAMES})\\s*:?\\s*)?(.+)$`);
const RELATED_MAJORS = new RegExp(`^${NUMBERING}관련학과\\s*:\\s*(.+)$`);
/** 시행처·관련학과·알림 같은 다른 항목 줄 (이어 쓴 줄로 붙이지 않음). "2. 전력공학"처럼 숫자로 시작하는 과목 줄은 이어 쓴 줄이다 */
const OTHER_ITEM = /^([①-⑳]|시 ?행 ?처|관련학과|※|\[|○|■|□|▶|<)/;

/** 취득방법 글 → 시험과목·검정방법·합격기준의 필기·실기 줄. 하나도 못 뽑으면 null */
export function parseAcquisition(text: string): AcquisitionInfo | null {
  const body = decodeLeftovers(text.split(TRAILING_BLOCK)[0]);
  const lines = normalizeLines(body);
  const info: AcquisitionInfo = CHANGE_NOTICE.test(body) ? { hasChangeNotice: true } : {};
  let current: AcquisitionSection | null = null;
  for (const line of lines) {
    const majors = line.match(RELATED_MAJORS);
    if (majors) info.relatedMajors = majors[1];
    const section = sectionOf(line);
    if (section) {
      current = section.title;
      if (section.inline) info[current] = [{ stage: "", text: section.inline }];
      continue;
    }
    if (!current) continue;
    const stageLine = line.match(STAGE_LINE);
    const stageLines = info[current] ?? [];
    if (stageLine) {
      info[current] = [...stageLines, { stage: stageLine[1] ?? "", text: stageLine[2].trim() }];
      continue;
    }
    const previous = stageLines.at(-1);
    // 들여 써서 이어진 줄은 앞 줄에 붙이고, 다른 항목이 나오면 그 절은 끝
    if (previous && !OTHER_ITEM.test(line)) previous.text = `${previous.text} ${line}`;
    else current = null;
  }
  return SECTION_TITLES.every((title) => info[title]?.length) ? info : null;
}

export function acquisitionOf(xml: string): AcquisitionInfo | null {
  const text = parseInfoXml(xml).get(ACQUISITION_INFO);
  return text ? parseAcquisition(text) : null;
}

export interface QualInfoSnapshot {
  version: 1;
  /** 종목코드 → 받은 시각과 뽑은 정보(못 뽑았으면 null) */
  items: Record<string, { fetchedAt: string; acquisition: AcquisitionInfo | null }>;
}

export function parseQualInfoSnapshot(text: string): QualInfoSnapshot {
  const parsed = JSON.parse(text) as QualInfoSnapshot;
  if (parsed.version !== 1 || typeof parsed.items !== "object") throw new Error("자격정보 파일 형식이 다릅니다");
  return parsed;
}
