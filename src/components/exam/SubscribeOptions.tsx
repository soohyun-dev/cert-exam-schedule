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

/** 구독 범위(전체·필기만·실기만…)를 고르면 구독 버튼·주소·파일이 그 범위로 바뀐다 */
export function SubscribeOptions({ options }: { options: FeedOption[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = options[selectedIndex];
  const webcalUrl = selected.url.replace(/^https?:\/\//, "webcal://");

  return (
    <div className="space-y-3">
      {options.length > 1 && (
        <div role="radiogroup" aria-label="구독 범위" className="flex gap-1 rounded-2xl bg-canvas p-1">
          {options.map((option, index) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={index === selectedIndex}
              onClick={() => setSelectedIndex(index)}
              className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold ${
                index === selectedIndex ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-sub hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <a href={webcalUrl} className={`${BUTTON} bg-brand text-white hover:bg-brand-strong`}>
          캘린더 구독
        </a>
        <a href={selected.path} download={selected.fileName} className={`${BUTTON} bg-canvas text-ink hover:bg-line`}>
          .ics 파일 받기
        </a>
      </div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 py-1.5 text-xs">{selected.url}</code>
        <CopyButton text={selected.url} />
      </div>
    </div>
  );
}
