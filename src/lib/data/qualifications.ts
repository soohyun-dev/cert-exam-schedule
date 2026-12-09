import { XMLParser } from "fast-xml-parser";
import { toArray } from "../utils/array";
import { throwIfGatewayError, throwIfNotOk } from "./errors";
import { PROFESSIONAL_GRADE, type Grade, type Qualification } from "./types";

/** 국가자격 종목 목록 정보 (InquiryListNationalQualifcationSVC/getList) item */
interface RawQualificationItem {
  jmcd: string;
  jmfldnm: string;
  qualgbcd: string;
  seriesnm: string;
  obligfldnm?: string;
  mdobligfldnm?: string;
}

interface QualificationListResponse {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: {
      items?: { item?: RawQualificationItem | RawQualificationItem[] } | "";
    };
  };
}

const xmlParser = new XMLParser({ parseTagValue: false, trimValues: true });

/** 종목 목록 XML → 국가기술자격(T)과 국가전문자격(S) 종목 */
export function parseQualificationListXml(xml: string): Qualification[] {
  const doc = xmlParser.parse(xml) as QualificationListResponse;
  throwIfGatewayError(doc);
  throwIfNotOk(doc.response?.header);

  const items = doc.response?.body?.items;
  const rawList = items && typeof items === "object" ? toArray(items.item) : [];
  return rawList.flatMap(toQualification);
}

function toQualification(raw: RawQualificationItem): Qualification[] {
  const name = String(raw.jmfldnm).trim();
  const seriesName = String(raw.seriesnm).trim();
  const grade = gradeOf(String(raw.qualgbcd).trim(), seriesName, name);
  if (!grade) return [];
  if (grade === PROFESSIONAL_GRADE) {
    // 국가전문자격은 직무분야가 비어 있어 자격 계열명(seriesnm)을 분야로 쓴다
    return [
      {
        jmCd: String(raw.jmcd).padStart(4, "0"),
        name,
        slug: toSlug(name),
        grade,
        field: seriesName,
        subField: "",
      },
    ];
  }
  return [
    {
      jmCd: String(raw.jmcd).padStart(4, "0"),
      name,
      slug: toSlug(name),
      grade,
      field: String(raw.obligfldnm ?? "").trim(),
      subField: String(raw.mdobligfldnm ?? "").trim(),
    },
  ];
}

/** 자격 구분 코드별 등급. 과정평가형(C) 등 다른 구분은 다루지 않는다 */
function gradeOf(qualificationCode: string, seriesName: string, name: string): Grade | null {
  if (qualificationCode === "S") return PROFESSIONAL_GRADE;
  if (qualificationCode === "T") return toGrade(seriesName, name);
  return null;
}

/** 국가기술자격 등급. API의 seriesnm은 기사·산업기사를 모두 "기사"로 주므로 종목명으로 구분한다. */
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
    .replace(/[()[\]·・/\\,.&\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
