/** API가 1건이면 객체, 여러 건이면 배열로 주는 경우를 배열로 맞춘다. */
export function toArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}
