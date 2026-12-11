"use client";

import Link from "@/components/common/Link";
import { roundLabelOf } from "@/lib/calendar/feeds";
import { useAlertSubscriptions } from "@/lib/alerts/useAlertSubscriptions";

/** 내 종목 아래: 휴대폰 알림을 받는 시험을 한곳에서 보고 끈다 (앱 알림을 켠 적이 있을 때만 보임) */
export function AlertSubscriptionList() {
  const { subscriptions, unsubscribe } = useAlertSubscriptions();
  if (subscriptions.length === 0) return null;

  return (
    <section aria-labelledby="alert-subscriptions-title" className="space-y-2 rounded-card bg-white p-5">
      <h3 id="alert-subscriptions-title" className="text-sm font-bold">
        🔔 휴대폰 알림 받는 시험 <span className="text-brand-strong">{subscriptions.length}</span>
      </h3>
      <ul className="divide-y divide-line text-sm">
        {subscriptions.map(({ slug, name, roundKey }) => (
          <li key={slug} className="flex items-center justify-between gap-3 py-2">
            <Link href={`/exam/${slug}`} className="min-w-0 truncate hover:underline">
              {name} <span className="text-sub">· {roundKey ? roundLabelOf(roundKey) : "다음 공고"}</span>
            </Link>
            <button type="button" onClick={() => unsubscribe(slug)} className="shrink-0 font-semibold text-sub hover:text-ink">
              끄기
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
