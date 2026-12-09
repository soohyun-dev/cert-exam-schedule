"use client";

import { useState } from "react";
import type { SelectableRound } from "@/lib/calendar/events";
import { calendarFileName, filterIcsEvents } from "@/lib/calendar/ics";

interface CustomIcsDownloadProps {
  qualificationName: string;
  rounds: SelectableRound[];
  stages: string[];
  /** 전체 일정 피드 경로. 받아서 고른 것만 남긴다 */
  feedPath: string;
}

type DownloadState = "idle" | "loading" | "error";

/**
 * 원하는 회차·단계만 담은 .ics 파일. 정적 호스팅이라 조합마다 구독 주소를 만들 수 없어,
 * 전체 피드를 브라우저에서 받아 고른 일정만 남긴 파일을 만든다 (자동 갱신은 안 됨).
 */
export function CustomIcsDownload({ qualificationName, rounds, stages, feedPath }: CustomIcsDownloadProps) {
  const [pickedRounds, setPickedRounds] = useState<Set<string>>(() => new Set(rounds.map((r) => r.key)));
  const [pickedStages, setPickedStages] = useState<Set<string>>(() => new Set(stages));
  const [state, setState] = useState<DownloadState>("idle");
  const hasSelection = pickedRounds.size > 0 && pickedStages.size > 0;

  async function download() {
    setState("loading");
    try {
      const response = await fetch(feedPath);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const name = `${qualificationName} 선택 일정`;
      const ics = filterIcsEvents(await response.text(), ({ roundKey, stage }) => pickedRounds.has(roundKey) && pickedStages.has(stage), name);
      saveFile(ics, calendarFileName(`${qualificationName}-선택`));
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="space-y-4 pt-3">
      <ChipGroup label="회차" items={rounds.map((r) => ({ key: r.key, label: r.label }))} picked={pickedRounds} onChange={setPickedRounds} />
      {stages.length > 1 && <ChipGroup label="단계" items={stages.map((stage) => ({ key: stage, label: stage }))} picked={pickedStages} onChange={setPickedStages} />}
      <button
        type="button"
        disabled={!hasSelection || state === "loading"}
        onClick={download}
        className="press w-full rounded-2xl bg-ink px-4 py-3 text-sm font-bold text-white hover:bg-ink/90"
      >
        {state === "loading" ? "만드는 중…" : `선택한 ${pickedRounds.size}개 회차 받기`}
      </button>
      {state === "error" && <p className="text-sm text-bad">파일을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>}
      <p className="text-xs text-sub">고른 일정만 담은 파일이라 일정이 바뀌어도 자동으로 반영되지 않아요. 자동 반영이 필요하면 위의 구독을 쓰세요.</p>
    </div>
  );
}

function ChipGroup({
  label,
  items,
  picked,
  onChange,
}: {
  label: string;
  items: { key: string; label: string }[];
  picked: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  function toggle(key: string) {
    const next = new Set(picked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(next);
  }

  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold text-sub">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const isPicked = picked.has(item.key);
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={isPicked}
              onClick={() => toggle(item.key)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                isPicked ? "bg-brand-soft text-brand-strong shadow-[0_0_0_1.5px_var(--color-brand)]" : "bg-white text-sub shadow-[0_0_0_1px_var(--color-line)] hover:text-ink"
              }`}
            >
              {isPicked && <span aria-hidden>✓ </span>}
              {item.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function saveFile(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
