"use client";

import { useCallback } from "react";
import { createLocalStore } from "../utils/localStore";
import { mirrorSubscriptions } from "./appAlerts";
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
  const unsubscribe = useCallback((slug: string) => save(removeSubscription(store.read(), slug)), []);
  return { subscriptions: value ?? EMPTY, isReady: value !== null, subscribe, unsubscribe };
}
