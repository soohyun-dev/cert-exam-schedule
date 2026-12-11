"use client";

import { useEffect, useRef, useState } from "react";

type CardImage = { state: "idle" } | { state: "drawing" } | { state: "ready"; blob: Blob; url: string } | { state: "error" };

const BUTTON = "press rounded-full px-4 py-2.5 text-sm font-bold";

interface CardImageButtonProps {
  buttonLabel: string;
  buttonClassName: string;
  /** 대화상자 제목 */
  title: string;
  fileName: string;
  imageAlt: string;
  shareTitle: string;
  /** 누를 때 카드를 그린다 (그리는 코드는 여기서 동적 import) */
  draw(): Promise<Blob>;
}

/** 공유 카드 만들기: 누르면 브라우저에서 이미지를 그려 보여 주고 공유(휴대폰)·저장한다 */
export function CardImageButton({ buttonLabel, buttonClassName, title, fileName, imageAlt, shareTitle, draw }: CardImageButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState<CardImage>({ state: "idle" });

  useEffect(() => () => {
    if (image.state === "ready") URL.revokeObjectURL(image.url);
  }, [image]);

  const open = async () => {
    dialogRef.current?.showModal();
    setImage({ state: "drawing" });
    try {
      const blob = await draw();
      setImage({ state: "ready", blob, url: URL.createObjectURL(blob) });
    } catch {
      setImage({ state: "error" });
    }
  };

  const fileOf = (blob: Blob) => new File([blob], fileName, { type: "image/png" });
  const share = async (blob: Blob) => {
    try {
      await navigator.share({ files: [fileOf(blob)], title: shareTitle, url: window.location.href });
    } catch {
      // 사용자가 공유 창을 닫아도 오류로 다루지 않는다
    }
  };
  const canShareFile = (blob: Blob) => typeof navigator.canShare === "function" && navigator.canShare({ files: [fileOf(blob)] });

  return (
    <>
      <button type="button" onClick={open} className={buttonClassName}>
        {buttonLabel}
      </button>
      <dialog ref={dialogRef} aria-label={title} className="m-auto w-[min(92vw,420px)] rounded-card bg-white p-5 backdrop:bg-ink/40">
        <div className="space-y-4">
          <p className="font-bold">{title}</p>
          <div className="aspect-[4/5] overflow-hidden rounded-xl bg-canvas">
            {image.state === "ready" ? (
              // eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 막 그린 이미지(blob 주소)
              <img src={image.url} alt={imageAlt} className="h-full w-full animate-rise object-contain" />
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
