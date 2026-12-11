"use client";

import { useEffect } from "react";
import { requestAlertCheck } from "@/lib/alerts/appAlerts";
import { registerServiceWorker } from "@/lib/pwa/install";

/**
 * 배포된 사이트에서만 서비스 워커를 켠다 (개발 중에는 저장본이 화면을 헷갈리게 함).
 * 앱 알림을 켠 사람이면 열 때마다 오늘 알림을 한 번 확인한다(브라우저의 주기 확인이 늦을 수 있음).
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    registerServiceWorker();
    requestAlertCheck();
  }, []);
  return null;
}
