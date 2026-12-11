"use client";

import { ShareButton } from "@/components/common/ShareButton";

const PRIMARY = "press inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-strong";
const SECONDARY = "press inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-ink hover:bg-line";

/** 이미지 저장 · 인쇄(PDF 저장) · 공유. 인쇄하면 포스터만 한 장에 나온다(나머지는 print:hidden) */
export function PosterActions({ imagePath, fileName, title, shareText = "자격증 시험일정을 한 장으로 정리했어요" }: { imagePath: string; fileName: string; title: string; shareText?: string }) {
  return (
    <div className="flex flex-wrap justify-center gap-2 print:hidden">
      <a href={imagePath} download={fileName} className={PRIMARY}>
        이미지 저장
      </a>
      <button type="button" onClick={() => window.print()} className={SECONDARY}>
        인쇄 · PDF 저장
      </button>
      <ShareButton title={title} text={shareText} />
    </div>
  );
}
