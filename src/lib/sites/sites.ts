import { XMLParser } from "fast-xml-parser";
import { throwIfGatewayError, throwIfNotOk } from "../data/errors";
import { toArray } from "../utils/array";

/*
 * 국가자격시험 시험장소 (InquiryExamAreaSVC, docs/API.md).
 * 원본은 지사별로 시험실 단위 행을 주고 운영 여부 항목이 없으며, "사용안함"·가상·교도소 같은 행이 섞여 있다.
 * 사용자 결정(2026-12-11): 공단 상설시험장과 디지털시험센터만, 같은 주소의 시험실은 한 곳으로 묶는다.
 */

/** 보여 주는 시행장소 구분 → 화면 이름 */
const SHOWN_KINDS: Record<string, SiteKind> = {
  "국가자격시험장(구공단상설)": "상설시험장",
  디지털시험센터: "디지털시험센터",
};
export type SiteKind = "상설시험장" | "디지털시험센터";

/** 일반 수험생이 고를 수 없는 행 */
const HIDDEN_NAME = /사용안함|미사용|사용불가|가상|접수불가|일반인|교도소|동포|chinese|vietnamese|연기시험자|편의제공|임시|추후배정|시험본부/i;
/** 같은 주소의 여러 이름 중 장소 이름다운 것 (원본엔 "삼각대" 같은 시험실 메모도 섞여 있음) */
const SITE_LIKE_NAME = /시험장|시험센터|학교|대학|학원|공단|센터/;
/** 한글 두 글자 이상이 없는 이름(".")은 버린다 */
const MEANINGFUL_NAME = /[가-힣]{2,}/;
/** "00시험장"처럼 숫자로 시작하는 이름은 자리 표시용 */
const PLACEHOLDER_NAME = /^\d/;
const PARKING_NOTE = /주차\s*(절대\s*)?(불가|매우\s*협소|협소)/;

/** 주소 첫 단어 → 시·도 (원본은 "서울특별시"·"서울"·"서울시"처럼 섞어 씀) */
const REGION_BY_PREFIX: [prefix: string, region: string][] = [
  ["서울", "서울"],
  ["경기", "경기"],
  ["인천", "인천"],
  ["부산", "부산"],
  ["대구", "대구"],
  ["대전", "대전"],
  ["울산", "울산"],
  ["세종", "세종"],
  ["강원", "강원"],
  ["충청북", "충북"],
  ["충북", "충북"],
  ["충청남", "충남"],
  ["충남", "충남"],
  ["전북", "전북"],
  ["전라북", "전북"],
  // 2026년 주소에 쓰이는 통합 이름. 광주·전남 주소가 함께 들어 있다
  ["전남광주", "광주·전남"],
  ["광주", "광주·전남"],
  ["전남", "광주·전남"],
  ["전라남", "광주·전남"],
  ["경상북", "경북"],
  ["경북", "경북"],
  ["경상남", "경남"],
  ["경남", "경남"],
  ["제주", "제주"],
];
export const SITE_REGIONS = ["서울", "경기", "인천", "강원", "대전", "세종", "충북", "충남", "광주·전남", "전북", "대구", "경북", "부산", "울산", "경남", "제주"] as const;

interface RawSite {
  address?: string;
  examAreaGbNm?: string;
  examAreaNm?: string;
  plceLoctGid?: string;
  telNo?: string;
}

interface SiteResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: { items?: { item?: RawSite | RawSite[] } | "" };
  };
}

export interface SiteRow {
  name: string;
  kind: string;
  address: string;
  guide: string;
  tel: string;
}

export interface ExamSite {
  region: string;
  /** 시·군·구 (주소 둘째 단어) */
  district: string;
  name: string;
  kind: SiteKind;
  address: string;
  guide: string | null;
  tel: string | null;
  /** 원본 이름에 붙은 주차 안내 (예: "주차 불가") */
  parking: string | null;
}

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

export function parseSiteXml(xml: string): SiteRow[] {
  const doc = xmlParser.parse(xml) as SiteResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);
  const items = doc.response?.body?.items;
  const rows = items && typeof items === "object" ? toArray(items.item) : [];
  return rows.map((row) => ({
    name: row.examAreaNm?.trim() ?? "",
    kind: row.examAreaGbNm?.trim() ?? "",
    address: row.address?.trim() ?? "",
    guide: row.plceLoctGid?.trim() ?? "",
    tel: row.telNo?.trim() ?? "",
  }));
}

export function regionOf(address: string): string | null {
  const first = address.split(/\s/)[0] ?? "";
  return REGION_BY_PREFIX.find(([prefix]) => first.startsWith(prefix))?.[1] ?? null;
}

/** 시험실·층·주차 꼬리표를 떼어 장소 이름만. 예: "서울강남디지털국가자격시험센터[CBT 1실]" → "서울강남디지털국가자격시험센터" */
export function siteNameOf(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, "")
    .replace(/_.*$/, "")
    .replace(/\s*\d+실.*$/, "")
    .replace(/\s*\d+층.*$/, "")
    .replace(/\(\d+시험실\)/, "")
    .replace(/\(주차[^)]*\)/, "")
    .replace(/★[^★]*★?/g, "")
    .replace(/\([^)]*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 도로명 주소의 "…로/길 번호"까지 (뒤의 건물·층 설명은 행마다 달라 같은 장소가 여러 개로 갈림) */
const ROAD_ADDRESS = /^(.*?(?:로|길)\s*(?:지하\s*)?\d+(?:-\d+)?)/;

/** 같은 장소를 가리키는 주소 키: 시·도 표기, 괄호 속 동 이름, 건물·층 설명, 공백 차이를 무시 */
export function addressKeyOf(region: string, address: string): string {
  const rest = address.replace(/\(.*?\)/g, " ").split(/\s+/).slice(1).join(" ");
  const road = rest.match(ROAD_ADDRESS)?.[1] ?? rest;
  return `${region}|${road.replace(/\s+/g, "")}`;
}

/** 공단 시험장의 정식 이름 꼴 */
const OFFICIAL_NAME = /국가자격시험(장|센터)|디지털시험센터/;
const nameScoreOf = (name: string) => (OFFICIAL_NAME.test(name) ? 2 : SITE_LIKE_NAME.test(name) ? 1 : 0);

/** 이름 고르기: 공단 정식 이름 → 장소 이름다운 것 → 짧은 것 */
function isBetterName(candidate: string, current: string): boolean {
  const scoreGap = nameScoreOf(candidate) - nameScoreOf(current);
  return scoreGap === 0 ? candidate.length < current.length : scoreGap > 0;
}

/** 전화번호 숫자만 오는 것을 지역번호에 맞춰 하이픈 (02 / 0XX) */
export function formatTel(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const isSeoul = digits.startsWith("02");
  const isValidLength = isSeoul ? digits.length >= 9 && digits.length <= 10 : digits.length >= 10 && digits.length <= 11;
  if (!isValidLength) return raw || null;
  const areaLength = isSeoul ? 2 : 3;
  const rest = digits.slice(areaLength);
  return `${digits.slice(0, areaLength)}-${rest.slice(0, rest.length - 4)}-${rest.slice(-4)}`;
}

/** 원본 행 → 보여 줄 시험장 (상설·디지털만, 숨길 행 제외, 같은 주소는 하나로) */
export function cleanSites(rows: SiteRow[]): ExamSite[] {
  const byAddress = new Map<string, ExamSite>();
  for (const row of rows) {
    const kind = SHOWN_KINDS[row.kind];
    const region = regionOf(row.address);
    if (!kind || !region || HIDDEN_NAME.test(row.name)) continue;
    const name = siteNameOf(row.name);
    if (!MEANINGFUL_NAME.test(name) || PLACEHOLDER_NAME.test(name)) continue;
    const key = addressKeyOf(region, row.address);
    const existing = byAddress.get(key);
    const parking = row.name.match(PARKING_NOTE)?.[0].replace(/\s+/g, " ") ?? null;
    if (existing) {
      // 같은 장소 여러 행: 안내·전화는 고른 이름의 행 것만 쓴다(원본엔 다른 장소의 찾아가는 길이 붙은 행도 있음)
      if (isBetterName(name, existing.name)) Object.assign(existing, { name, address: row.address, guide: row.guide || null, tel: formatTel(row.tel), parking });
      // 원본이 같은 장소를 상설·디지털로 섞어 적은 경우가 있어 디지털을 우선
      if (kind === "디지털시험센터") existing.kind = kind;
      continue;
    }
    byAddress.set(key, {
      region,
      district: row.address.split(/\s+/)[1] ?? "",
      name,
      kind,
      address: row.address,
      guide: row.guide || null,
      tel: formatTel(row.tel),
      parking,
    });
  }
  return [...byAddress.values()].sort((a, b) => a.region.localeCompare(b.region) || a.district.localeCompare(b.district) || a.name.localeCompare(b.name));
}

export interface SitesSnapshot {
  version: 1;
  fetchedAt: string;
  sites: ExamSite[];
}

export function parseSitesSnapshot(text: string): SitesSnapshot {
  const parsed = JSON.parse(text) as SitesSnapshot;
  if (parsed.version !== 1 || !Array.isArray(parsed.sites)) throw new Error("시험장 파일 형식이 다릅니다");
  return parsed;
}

/** 주소로 지도 앱 검색 (API 없이 공개 검색 주소) */
export const mapSearchUrl = (address: string) => `https://map.naver.com/p/search/${encodeURIComponent(address)}`;

export const siteRegionSlugOf = (region: string) => region.replaceAll("·", "-");
export const siteRegionPath = (region: string) => `/exam-sites/${encodeURIComponent(siteRegionSlugOf(region))}`;
export const SITES_INDEX_PATH = "/exam-sites";
