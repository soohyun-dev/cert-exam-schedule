"use client";

import { useState } from "react";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { embedPathOf, widgetEmbedCode, WIDGET_HEIGHTS, WIDGET_SIZES, type WidgetSize } from "@/lib/embed/widget";
import type { SearchItem } from "@/lib/search/searchQualifications";

const FEEDBACK_MS = 2000;

/** 종목을 고르면 위젯 미리보기와 붙여 넣을 iframe 코드 */
export function WidgetBuilder() {
  const [picked, setPicked] = useState<SearchItem | null>(null);
  const [size, setSize] = useState<WidgetSize>("full");
  const [isCopied, setIsCopied] = useState(false);
  const code = picked && widgetEmbedCode(picked.slug, picked.name, size);

  const copy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), FEEDBACK_MS);
  };

  return (
    <div className="space-y-4">
      <QualificationSearch variant="kit" onSelect={setPicked} />
      {picked && code && (
        <div key={picked.slug} className="animate-step-in space-y-3">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 text-sm font-semibold">보여 줄 회차</legend>
            {WIDGET_SIZES.map((option) => (
              <label key={option.value} className="press rounded-full bg-canvas px-4 py-2 text-sm font-semibold has-checked:bg-brand-soft has-checked:text-brand-strong has-focus-visible:ring-2 has-focus-visible:ring-brand">
                <input type="radio" name="widget-size" value={option.value} checked={size === option.value} onChange={() => setSize(option.value)} className="sr-only" />
                {option.label}
              </label>
            ))}
          </fieldset>
          {/* 해시만 바뀌면 iframe이 다시 그리지 않아 key로 새로 연다 */}
          <iframe key={size} src={embedPathOf(picked.slug, size)} title={`${picked.name} 시험일정 위젯 미리보기`} height={WIDGET_HEIGHTS[size]} className="w-full rounded-xl border border-line bg-white" loading="lazy" />
          <code className="block rounded-xl bg-canvas p-3 text-xs break-all text-sub">{code}</code>
          <button type="button" onClick={copy} aria-live="polite" className="press rounded-full bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-strong">
            {isCopied ? "복사됨" : "코드 복사"}
          </button>
        </div>
      )}
    </div>
  );
}
