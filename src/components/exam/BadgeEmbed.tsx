"use client";

import { useState } from "react";
import { badgeEmbedHtml, badgePathOf } from "@/lib/seo/badge";

const FEEDBACK_MS = 2000;

/** 블로그·카페 글에 붙일 D-day 배지. 미리보기와 붙여 넣을 HTML 복사 (접어 둠) */
export function BadgeEmbed({
  slug,
  qualificationName,
}: {
  slug: string;
  qualificationName: string;
}) {
  const [isCopied, setIsCopied] = useState(false);
  // 종목 페이지 무게 상한(120KB) 때문에 미리보기·코드는 펼쳤을 때만 그린다
  const [isOpen, setIsOpen] = useState(false);
  const html = badgeEmbedHtml(slug, qualificationName);
  const copy = async () => {
    await navigator.clipboard.writeText(html);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), FEEDBACK_MS);
  };

  return (
    <details
      className="rounded-card bg-white p-5 text-sm"
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="font-semibold">
        블로그·카페에 D-day 배지 붙이기
      </summary>
      {isOpen && (
        <div className="mt-3 space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- 배포된 정적 SVG를 그대로 보여 준다 */}
          <img
            src={badgePathOf(slug)}
            alt={`${qualificationName} D-day 배지 미리보기`}
            height={24}
            loading="lazy"
          />
          <p className="text-sub">
            공부 기록 글에 붙이면 매일 D-day가 바뀝니다. 누르면 이 페이지로
            옵니다.
          </p>
          <code className="block rounded-xl bg-canvas p-3 text-xs break-all text-sub">
            {html}
          </code>
          <button
            type="button"
            onClick={copy}
            className="press rounded-full bg-brand px-4 py-2 font-bold text-white hover:bg-brand-strong"
            aria-live="polite"
          >
            {isCopied ? "복사됨" : "HTML 복사"}
          </button>
        </div>
      )}
    </details>
  );
}
