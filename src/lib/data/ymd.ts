import type { IsoDate, Period } from "./types";

const YMD_PATTERN = /^(\d{4})(\d{2})(\d{2})$/;

/** API 날짜 'YYYYMMDD' → 'YYYY-MM-DD'. 빈 값이나 형식이 틀리면 null */
export function parseYmd(value: unknown): IsoDate | null {
  if (value === null || value === undefined) return null;
  const match = YMD_PATTERN.exec(String(value).trim());
  if (!match) return null;

  const [, year, month, day] = match;
  const isValid = Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31;
  return isValid ? `${year}-${month}-${day}` : null;
}

/** 시작·종료가 모두 있으면 기간, 한쪽만 있으면 그날 하루, 둘 다 없으면 null */
export function parsePeriod(start: unknown, end: unknown): Period | null {
  const startDate = parseYmd(start);
  const endDate = parseYmd(end);
  if (startDate && endDate) {
    return startDate <= endDate ? { start: startDate, end: endDate } : { start: endDate, end: startDate };
  }
  const single = startDate ?? endDate;
  return single ? { start: single, end: single } : null;
}
