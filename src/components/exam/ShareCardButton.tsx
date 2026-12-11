"use client";

import { useEffect, useRef, useState } from "react";
import type { DdayCardContent } from "@/lib/share/ddayCard";
import { SITE } from "@/lib/site";

type CardImage = { state: "idle" } | { state: "drawing" } | { state: "ready"; blob: Blob; url: string } | { state: "error" };

const BUTTON = "press rounded-full px-4 py-2.5 text-sm font-bold";

/** 다음 일정 카드의 "D-day 카드 만들기": 이미지를 그려 보여 주고 공유(휴대폰)·저장한다 */
export function ShareCardButton({ content }: { content: Omit<DdayCardContent, "siteLabel" | "siteName"> }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState<CardImage>({ state: "idle" });
  const fileName = `${content.qualificationName}-${content.dday}.png`;

  useEffect(() => () => {
    if (image.state === "ready") URL.revokeObjectURL(image.url);
  }, [image]);

  const open = async () => {
    dialogRef.current?.showModal();
    setImage({ state: "drawing" });
    try {
      // 그리는 코드는 누를 때만 받는다
      const { drawDdayCard } = await import("@/lib/share/ddayCard");
      const blob = await drawDdayCard({ ...content, siteName: SITE.name, siteLabel: new URL(SITE.url).host });
      setImage({ state: "ready", blob, url: URL.createObjectURL(blob) });
    } catch {
      setImage({ state: "error" });
    }
  };

  const share = async (blob: Blob) => {
    const file = new File([blob], fileName, { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: `${content.qualificationName} ${content.dday}`, url: window.location.href });
    } catch {
      // 사용자가 공유 창을 닫아도 오류로 다루지 않는다
    }
  };
  const canShareFile = (blob: Blob) => typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([blob], fileName, { type: "image/png" })] });

  return (
    <>
      <button type="button" onClick={open} className="text-sm font-semibold text-brand-strong hover:underline">
        D-day 카드 만들기
      </button>
      <dialog ref={dialogRef} aria-label="D-day 카드" className="m-auto w-[min(92vw,420px)] rounded-card bg-white p-5 backdrop:bg-ink/40">
        <div className="space-y-4">
          <p className="font-bold">D-day 카드</p>
          <div className="aspect-[4/5] overflow-hidden rounded-xl bg-canvas">
            {image.state === "ready" ? (
              // eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 막 그린 이미지(blob 주소)
              <img src={image.url} alt={`${content.qualificationName} ${content.label} ${content.dday} 카드`} className="h-full w-full object-contain" />
            ) : image.state === "error" ? (
              <p className="p-5 text-sm text-sub">이미지를 만들지 못했어요. 다른 브라우저에서 다시 시도해 주세요.</p>
            ) : (
              <div className="skeleton h-full w-full" aria-hidden />
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => dialogRef.current?.close()} className={`${BUTTON} text-sub hover:text-ink`}>
              닫기
            </button>
            {image.state === "ready" && (
              <>
                <a href={image.url} download={fileName} className={`${BUTTON} bg-white text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-canvas`}>
                  이미지 저장
                </a>
                {canShareFile(image.blob) && (
                  <button type="button" onClick={() => share(image.blob)} className={`${BUTTON} bg-brand text-white hover:bg-brand-strong`}>
                    공유하기
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
