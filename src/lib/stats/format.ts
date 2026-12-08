const NUMBER_FORMAT = new Intl.NumberFormat("ko-KR");

export function formatCount(value: number): string {
  return `${NUMBER_FORMAT.format(value)}명`;
}

/** 0.2988 → '29.9%' */
export function formatRate(rate: number | null): string {
  return rate === null ? "-" : `${(rate * 100).toFixed(1)}%`;
}

/** 전년 대비 증감률. 전년 값이 없으면 null */
export function changeRate(current: number, previous: number | null): number | null {
  return previous ? (current - previous) / previous : null;
}
