"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface PopoverProps {
  /** 여는 버튼의 내용과 접근성 이름 */
  trigger: ReactNode;
  label: string;
  triggerClassName: string;
  /** 처음 열 때 (예: 공유 SDK 미리 받기) */
  onOpen?(): void;
  /** close를 받아 항목을 누르면 닫히게 */
  children(close: () => void): ReactNode;
}

/** 버튼 아래로 펼쳐지는 작은 메뉴. 바깥을 누르거나 Esc면 닫힌다 */
export function Popover({ trigger, label, triggerClassName, onOpen, children }: PopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = () => setIsOpen(false);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const toggle = () => {
    if (!isOpen) onOpen?.();
    setIsOpen(!isOpen);
  };

  return (
    <div ref={rootRef} className="relative">
      <button type="button" aria-label={label} aria-expanded={isOpen} aria-controls={panelId} onClick={toggle} onPointerEnter={onOpen} className={triggerClassName}>
        {trigger}
      </button>
      {isOpen && (
        <div id={panelId} role="group" aria-label={label} className="absolute top-full right-0 z-30 mt-2 w-max min-w-44 origin-top-right animate-menu-in rounded-2xl bg-white p-1.5 shadow-[0_12px_32px_rgba(16,24,20,0.16),0_0_0_1px_var(--color-line)]">
          {children(close)}
        </div>
      )}
    </div>
  );
}

/** 메뉴 항목 버튼 모양 */
export const MENU_ITEM = "press flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-50";
