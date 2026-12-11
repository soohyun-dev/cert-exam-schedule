"use client";

import type { AlertSubscription } from "./subscriptions";

/*
 * 앱 알림: 홈 화면에 설치한 앱(안드로이드 크롬)이 서버 없이 스스로 하루 한 번쯤 일정을 확인해 휴대폰 알림을 띄운다
 * (Periodic Background Sync). 확인 간격은 브라우저가 정해 늦거나 거를 수 있어, 앱을 열 때도 한 번 확인한다.
 * 아이폰·데스크톱 등 지원하지 않는 곳에서는 캘린더 알림을 쓴다. 이름·키는 public/sw.js와 맞춘다.
 */
export const ALERTS_CACHE = "exammoa-alerts";
export const SUBSCRIPTIONS_KEY = "/__alerts/subscriptions";
const SYNC_TAG = "exam-alerts";
/** 브라우저에 바라는 최소 확인 간격 (실제 간격은 브라우저가 정함) */
const SYNC_MIN_INTERVAL_MS = 12 * 60 * 60 * 1000;
const CHECK_MESSAGE = { type: "check-alerts" };

interface PeriodicSyncManager {
  register(tag: string, options: { minInterval: number }): Promise<void>;
  unregister(tag: string): Promise<void>;
}
type RegistrationWithSync = ServiceWorkerRegistration & { periodicSync?: PeriodicSyncManager };

export function isAppAlertSupported(): boolean {
  return "serviceWorker" in navigator && "Notification" in window && "periodicSync" in ServiceWorkerRegistration.prototype;
}

export function isInstalledApp(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function isAndroid(): boolean {
  return /Android/.test(navigator.userAgent);
}

export function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

/** 서비스 워커가 읽는 사본 */
export async function mirrorSubscriptions(list: AlertSubscription[]): Promise<void> {
  if (!("caches" in window)) return;
  const cache = await caches.open(ALERTS_CACHE);
  await cache.put(SUBSCRIPTIONS_KEY, new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json" } }));
}

export type EnableResult = "enabled" | "denied" | "unsupported";

/** 알림 권한을 받고 주기 확인을 등록한다. 등록이 막히면(설치 안 됨 등) unsupported */
export async function enableAppAlerts(): Promise<EnableResult> {
  if (!isAppAlertSupported()) return "unsupported";
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const registration = (await navigator.serviceWorker.ready) as RegistrationWithSync;
  try {
    await registration.periodicSync?.register(SYNC_TAG, { minInterval: SYNC_MIN_INTERVAL_MS });
  } catch {
    return "unsupported";
  }
  registration.active?.postMessage(CHECK_MESSAGE);
  return "enabled";
}

export async function disableAppAlerts(): Promise<void> {
  if (!isAppAlertSupported()) return;
  const registration = (await navigator.serviceWorker.ready) as RegistrationWithSync;
  await registration.periodicSync?.unregister(SYNC_TAG).catch(() => {});
}

/** 앱을 열 때 한 번: 주기 확인이 늦어도 오늘 알림을 놓치지 않게 */
export function requestAlertCheck(): void {
  if (!("serviceWorker" in navigator) || !("Notification" in window) || Notification.permission !== "granted") return;
  navigator.serviceWorker.ready.then((registration) => registration.active?.postMessage(CHECK_MESSAGE)).catch(() => {});
}
