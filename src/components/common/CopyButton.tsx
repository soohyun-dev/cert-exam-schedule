"use client";

import { useState } from "react";

const FEEDBACK_MS = 2000;

/** 텍스트를 클립보드에 복사하고 잠깐 "복사됨"을 보여준다 */
export function CopyButton({ text, label = "주소 복사" }: { text: string; label?: string }) {
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), FEEDBACK_MS);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      <span aria-live="polite">{isCopied ? "복사됨" : label}</span>
    </button>
  );
}
