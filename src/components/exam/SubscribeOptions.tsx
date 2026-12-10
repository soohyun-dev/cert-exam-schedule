"use client";

import { useState } from "react";
import { CopyButton } from "@/components/common/CopyButton";

export interface FeedOption {
  /** 예: "전체", "필기만" */
  label: string;
  /** 사이트 기준 경로 (다운로드) */
  path: string;
  /** 절대 URL (구독) */
  url: string;
  fileName: string;
}

const BUTTON = "press inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold";
const DISABLED_BUTTON = "inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold bg-canvas text-sub cursor-not-allowed";

/**
 * 구독 범위(전체·필기만·실기만…)를 먼저 고르게 하고, 고른 범위로 구독 버튼·주소·파일을 연다.
 * 기본값을 '전체'로 두면 필기만 필요한 사람도 모든 일정을 구독하게 되므로 처음에는 아무것도 고르지 않는다.
 * 범위가 하나뿐이면(단계가 하나인 종목) 고를 것이 없으니 바로 연다.
 */
export function SubscribeOptions({ options }: { options: FeedOption[] }) {
  const needsChoice = options.length > 1;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(needsChoice ? null : 0);
  const selected = selectedIndex === null ? null : options[selectedIndex];

  return (
    <div className="space-y-3">
      {needsChoice && (
        <div className="space-y-2">
          <p id="subscribe-scope" className="text-sm font-semibold">
            어떤 일정을 받을까요?
          </p>
          <div role="radiogroup" aria-labelledby="subscribe-scope" className="flex gap-1 rounded-2xl bg-canvas p-1">
            {options.map((option, index) => (
              <button
                key={option.label}
                type="button"
                role="radio"
                aria-checked={index === selectedIndex}
                onClick={() => setSelectedIndex(index)}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold ${
                  index === selectedIndex ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-ink/70 hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {selected ? <FeedActions feed={selected} /> : <PendingActions />}
    </div>
  );
}

function FeedActions({ feed }: { feed: FeedOption }) {
  const webcalUrl = feed.url.replace(/^https?:\/\//, "webcal://");
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <a href={webcalUrl} className={`${BUTTON} bg-brand text-white hover:bg-brand-strong`}>
          캘린더 구독
        </a>
        <a href={feed.path} download={feed.fileName} className={`${BUTTON} bg-canvas text-ink hover:bg-line`}>
          .ics 파일 받기
        </a>
      </div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 py-1.5 text-xs">{feed.url}</code>
        <CopyButton text={feed.url} />
      </div>
    </>
  );
}

/** 범위를 고르기 전: 버튼 자리는 지키되 누를 수 없게 (고르면 레이아웃이 흔들리지 않는다) */
function PendingActions() {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled className={DISABLED_BUTTON}>
          캘린더 구독
        </button>
        <button type="button" disabled className={DISABLED_BUTTON}>
          .ics 파일 받기
        </button>
      </div>
      <p className="rounded-lg bg-canvas px-3 py-1.5 text-xs text-sub">위에서 받을 일정을 고르면 구독 주소가 나와요.</p>
    </>
  );
}
