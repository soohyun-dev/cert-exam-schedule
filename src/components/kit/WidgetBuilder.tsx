"use client";

import { useState } from "react";
import { QualificationSearch } from "@/components/search/QualificationSearch";
import { embedPathOf, widgetEmbedCode, WIDGET_HEIGHT } from "@/lib/embed/widget";
import type { SearchItem } from "@/lib/search/searchQualifications";

const FEEDBACK_MS = 2000;

/** 종목을 고르면 위젯 미리보기와 붙여 넣을 iframe 코드 */
export function WidgetBuilder() {
  const [picked, setPicked] = useState<SearchItem | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const code = picked && widgetEmbedCode(picked.slug, picked.name);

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
          <iframe src={embedPathOf(picked.slug)} title={`${picked.name} 시험일정 위젯 미리보기`} height={WIDGET_HEIGHT} className="w-full rounded-xl border border-line bg-white" loading="lazy" />
          <code className="block rounded-xl bg-canvas p-3 text-xs break-all text-sub">{code}</code>
          <button type="button" onClick={copy} aria-live="polite" className="press rounded-full bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-strong">
            {isCopied ? "복사됨" : "코드 복사"}
          </button>
        </div>
      )}
    </div>
  );
}
