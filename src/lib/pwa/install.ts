"use client";

import { useEffect, useState } from "react";

/** 안드로이드·데스크톱 크롬이 주는 설치 요청 (표준 타입에 없음) */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallMethod = { kind: "prompt"; install: () => Promise<boolean> } | { kind: "ios" } | { kind: "none" };

const DISMISS_KEY = "exammoa:install-dismissed";

/*
 * beforeinstallprompt는 페이지가 뜨자마자 한 번 오므로, 화면 부품이 그리기 전에 받아 둔다
 * (registerServiceWorker가 앱이 시작될 때 부른다).
 */
let deferredPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    listeners.forEach((notify) => notify());
  });
}

export function registerServiceWorker() {
  captureInstallPrompt();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
}

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** iOS 사파리는 설치 요청이 없어 '공유 → 홈 화면에 추가'를 안내해야 한다 */
function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

function methodNow(): InstallMethod {
  if (isStandalone() || localStorage.getItem(DISMISS_KEY)) return { kind: "none" };
  if (deferredPrompt) {
    const prompt = deferredPrompt;
    return {
      kind: "prompt",
      install: async () => {
        await prompt.prompt();
        const { outcome } = await prompt.userChoice;
        deferredPrompt = null;
        return outcome === "accepted";
      },
    };
  }
  return isIos() ? { kind: "ios" } : { kind: "none" };
}

/** 이 기기에서 홈 화면 설치를 안내할 방법. 이미 설치했거나 닫았으면 none */
export function useInstallMethod(): { method: InstallMethod; dismiss: () => void } {
  const [method, setMethod] = useState<InstallMethod>({ kind: "none" });
  useEffect(() => {
    const update = () => setMethod(methodNow());
    update();
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);
  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setMethod({ kind: "none" });
  };
  return { method, dismiss };
}
