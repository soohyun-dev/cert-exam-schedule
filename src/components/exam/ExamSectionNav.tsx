"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { ExamSectionLink } from "@/lib/exam/sections";

/** 섹션 제목이 화면 위에서 이만큼 아래(상단 바 + 칩 줄)를 지나면 그 섹션을 보고 있는 것으로 본다 */
const ACTIVE_LINE_PX = 140;

const isChipShown = (id: string) => document.querySelector<HTMLElement>(`[data-section="${id}"]`)?.offsetParent !== null;

/** 지금 보고 있는 섹션: 제목 줄을 지난 섹션 중 가장 아래 것 (칩 순서와 화면 순서가 달라도 맞게) */
function currentSectionId(sections: ExamSectionLink[]): string | null {
  let current: { id: string; top: number } | null = null;
  for (const section of sections) {
    // 숨긴 칩(넓은 화면의 옆 열 섹션)은 늘 화면에 붙어 있어 "보고 있는 섹션"으로 치지 않는다
    if (!isChipShown(section.id)) continue;
    const top = document.getElementById(section.id)?.getBoundingClientRect().top;
    if (top === undefined || top > ACTIVE_LINE_PX) continue;
    if (!current || top > current.top) current = { id: section.id, top };
  }
  return current?.id ?? null;
}

/** 앵커 기본 동작(순간 이동) 대신 부드럽게 내려가고, 주소에는 #섹션을 남긴다(움직임 줄이기 설정이면 바로 이동) */
function scrollToSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", `#${id}`);
}

/**
 * 종목 페이지 제목 아래 가로 칩. 스크롤해도 위에 붙어 있고, 보고 있는 섹션 칩을 표시한다.
 * 칩은 같은 페이지 안 앵커(#stats 등)라 페이지 이동 없이 그 섹션으로 내려간다.
 */
export function ExamSectionNav({ sections }: { sections: ExamSectionLink[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setActiveId(currentSectionId(sections)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      cancelAnimationFrame(frame);
    };
  }, [sections]);

  // 칩 줄이 가로로 넘치면 보고 있는 칩이 보이게 가로로만 옮긴다(세로 스크롤은 건드리지 않음)
  useEffect(() => {
    const list = listRef.current;
    const chip = activeId ? list?.querySelector<HTMLElement>(`[data-section="${activeId}"]`) : null;
    if (!list || !chip) return;
    const isOutside = chip.offsetLeft < list.scrollLeft || chip.offsetLeft + chip.offsetWidth > list.scrollLeft + list.clientWidth;
    if (isOutside) list.scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
  }, [activeId]);

  return (
    <nav aria-label="이 페이지 섹션" className="sticky top-14 z-10 -mx-5 bg-canvas/95 px-5 py-2.5 backdrop-blur sm:-mx-8 sm:px-8 lg:top-0 lg:-mx-10 lg:px-10 print:hidden">
      <ul ref={listRef} className="no-scrollbar flex gap-2 overflow-x-auto">
        {sections.map((section) => {
          const isActive = section.id === activeId;
          return (
            <li key={section.id} className={`shrink-0 ${section.isPinnedOnWide ? "2xl:hidden" : ""}`}>
              <a
                href={`#${section.id}`}
                data-section={section.id}
                onClick={(event) => scrollToSection(event, section.id)}
                aria-current={isActive ? "location" : undefined}
                className={`press block rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  isActive ? "bg-ink text-white" : "bg-white text-sub hover:text-ink"
                }`}
              >
                {section.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
