/*
 * 앱 알림 구독: 종목 하나에 회차 하나(또는 공고 전이면 전체). 브라우저에만 저장하고,
 * 서비스 워커가 읽을 수 있게 같은 내용을 Cache 저장소에도 둔다(서비스 워커는 localStorage를 못 읽음).
 */
export interface AlertSubscription {
  slug: string;
  name: string;
  /** 받을 회차. 예: "2026-1". null이면 그 종목의 모든 알림(내년 공고 전 등) */
  roundKey: string | null;
}

/** 즐겨찾기와 같은 상한 */
export const MAX_ALERT_SUBSCRIPTIONS = 20;

function isSubscription(value: unknown): value is AlertSubscription {
  if (typeof value !== "object" || value === null) return false;
  const { slug, name, roundKey } = value as Record<string, unknown>;
  return typeof slug === "string" && slug.length > 0 && typeof name === "string" && (roundKey === null || typeof roundKey === "string");
}

export function parseAlertSubscriptions(raw: string | null): AlertSubscription[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter(isSubscription)
      .filter((item) => !seen.has(item.slug) && seen.add(item.slug))
      .map(({ slug, name, roundKey }) => ({ slug, name, roundKey }))
      .slice(0, MAX_ALERT_SUBSCRIPTIONS);
  } catch {
    return [];
  }
}

/** 같은 종목이면 회차를 바꾸고, 없으면 맨 앞에 넣는다 */
export function upsertSubscription(list: AlertSubscription[], subscription: AlertSubscription): AlertSubscription[] {
  return [subscription, ...list.filter((item) => item.slug !== subscription.slug)].slice(0, MAX_ALERT_SUBSCRIPTIONS);
}

export function removeSubscription(list: AlertSubscription[], slug: string): AlertSubscription[] {
  return list.filter((item) => item.slug !== slug);
}
