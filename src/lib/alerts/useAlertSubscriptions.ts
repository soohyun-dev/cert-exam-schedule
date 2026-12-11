"use client";

import { useCallback } from "react";
import { createLocalStore } from "../utils/localStore";
import { disableAppAlerts, mirrorSubscriptions } from "./appAlerts";
import { parseAlertSubscriptions, removeSubscription, upsertSubscription, type AlertSubscription } from "./subscriptions";

const store = createLocalStore("cert-exam-schedule:alerts:v1", parseAlertSubscriptions);
const EMPTY: AlertSubscription[] = [];

function save(next: AlertSubscription[]) {
  store.write(next);
  mirrorSubscriptions(next).catch(() => {});
}

export function useAlertSubscriptions() {
  const value = store.useValue();
  const subscribe = useCallback((subscription: AlertSubscription) => save(upsertSubscription(store.read(), subscription)), []);
  const unsubscribe = useCallback((slug: string) => {
    const next = removeSubscription(store.read(), slug);
    save(next);
    // 받는 시험이 없으면 휴대폰이 쓸데없이 확인하지 않게 주기 확인도 끈다
    if (next.length === 0) disableAppAlerts();
  }, []);
  return { subscriptions: value ?? EMPTY, isReady: value !== null, subscribe, unsubscribe };
}
