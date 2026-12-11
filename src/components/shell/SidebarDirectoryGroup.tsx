"use client";

import Link from "@/components/common/Link";
import { useState } from "react";
import type { Grade } from "@/lib/data/types";
import { useSearchIndex } from "@/lib/search/useSearchIndex";

const SKELETON_ROWS = 6;

/** 한 등급. 처음 펼칠 때 전체 종목 색인을 받는다 (검색창과 같은 파일이라 한 번만 받음) */
export function SidebarDirectoryGroup({ grade, count }: { grade: Grade; count: number }) {
  const [wasOpened, setWasOpened] = useState(false);
  const index = useSearchIndex(wasOpened);

  return (
    <details className="group" onToggle={(event) => event.currentTarget.open && setWasOpened(true)}>
      <summary className="press flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-ink/80 hover:bg-canvas hover:text-ink [&::-webkit-details-marker]:hidden">
        <span>
          {grade} <span className="num ml-0.5 text-xs font-medium text-sub">{count}</span>
        </span>
        <span className="text-xs text-sub transition-transform group-open:rotate-90" aria-hidden>
          ›
        </span>
      </summary>
      <ul className="my-1 ml-3 space-y-0.5 border-l border-line pl-2">
        {index.state === "ready" &&
          index.data
            .filter((item) => item.grade === grade)
            .sort((a, b) => a.name.localeCompare(b.name, "ko"))
            .map((item) => (
              <li key={item.slug}>
                <Link href={`/exam/${item.slug}`} className="block truncate rounded-lg px-2 py-1.5 text-[13px] text-ink/75 hover:bg-canvas hover:text-ink">
                  {item.name}
                </Link>
              </li>
            ))}
        {index.state === "loading" &&
          Array.from({ length: Math.min(count, SKELETON_ROWS) }, (_, row) => (
            <li key={row} className="skeleton mx-2 my-1.5 h-4 rounded" aria-hidden />
          ))}
        {index.state === "error" && <li className="px-2 py-1.5 text-[13px] text-sub">목록을 불러오지 못했어요. 새로고침해 주세요.</li>}
      </ul>
    </details>
  );
}
