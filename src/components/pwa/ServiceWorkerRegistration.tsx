"use client";

import { useEffect } from "react";
import { registerServiceWorker } from "@/lib/pwa/install";

/** 배포된 사이트에서만 서비스 워커를 켠다 (개발 중에는 저장본이 화면을 헷갈리게 함) */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") registerServiceWorker();
  }, []);
  return null;
}
