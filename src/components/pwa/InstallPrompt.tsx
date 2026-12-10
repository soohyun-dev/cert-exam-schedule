"use client";

import { useInstallMethod } from "@/lib/pwa/install";

/** 내 종목 아래 '홈 화면에 추가' 안내. 설치했거나 닫으면 다시 보이지 않는다 */
export function InstallPrompt() {
  const { method, dismiss } = useInstallMethod();
  if (method.kind === "none") return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-card bg-white p-4 text-sm" data-testid="install-prompt">
      <p className="min-w-0 flex-1">
        <strong>홈 화면에 추가</strong>하면 앱처럼 바로 열리고, 인터넷이 끊겨도 내 종목 일정을 볼 수 있어요.
        {method.kind === "ios" && <span className="mt-1 block text-sub">사파리 아래쪽 공유 버튼 → &lsquo;홈 화면에 추가&rsquo;를 누르세요.</span>}
      </p>
      <div className="flex shrink-0 gap-2">
        {method.kind === "prompt" && (
          <button
            type="button"
            onClick={() => method.install().then((accepted) => accepted && dismiss())}
            className="press rounded-full bg-brand px-4 py-2 font-bold text-white hover:bg-brand-strong"
          >
            추가하기
          </button>
        )}
        <button type="button" onClick={dismiss} className="press rounded-full px-3 py-2 font-semibold text-sub hover:text-ink">
          닫기
        </button>
      </div>
    </div>
  );
}
