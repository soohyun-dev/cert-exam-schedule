import { TECHNICAL_GRADES, type Grade } from "../data/types";

/** 내가 딴 자격증 하나. 브라우저(localStorage)에만 저장한다 */
export interface Certificate {
  slug: string;
  name: string;
  grade: Grade;
  year: number;
}

export const CERTIFICATES_KEY = "cert-exam-schedule:certificates:v1";

const isCertificate = (value: unknown): value is Certificate => {
  const item = value as Certificate;
  return typeof item?.slug === "string" && typeof item.name === "string" && typeof item.grade === "string" && Number.isInteger(item.year);
};

export function parseCertificates(raw: string | null): Certificate[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCertificate) : [];
  } catch {
    return [];
  }
}

/** 최근에 딴 순, 같은 해는 높은 등급 순 */
export function sortCertificates(list: Certificate[]): Certificate[] {
  const gradeOrder = (grade: Grade) => (TECHNICAL_GRADES.includes(grade) ? TECHNICAL_GRADES.indexOf(grade) : TECHNICAL_GRADES.length);
  return [...list].sort((a, b) => b.year - a.year || gradeOrder(a.grade) - gradeOrder(b.grade) || a.name.localeCompare(b.name, "ko"));
}

/** 같은 종목은 하나만 (다시 넣으면 연도를 바꾼다) */
export function addCertificate(list: Certificate[], item: Certificate): Certificate[] {
  return sortCertificates([...list.filter((saved) => saved.slug !== item.slug), item]);
}

export function removeCertificate(list: Certificate[], slug: string): Certificate[] {
  return list.filter((saved) => saved.slug !== slug);
}
