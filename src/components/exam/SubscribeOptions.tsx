"use client";

import { useState } from "react";
import { CopyButton } from "@/components/common/CopyButton";
import { selectableRounds, type SelectableRound } from "@/lib/calendar/events";
import { feedFileNameOf, feedPathOf, type FeedScope } from "@/lib/calendar/feeds";
import type { IsoDate } from "@/lib/data/types";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { SITE } from "@/lib/site";

interface SubscribeOptionsProps {
  slug: string;
  qualificationName: string;
  /** 종목의 모든 회차. 오늘 기준 끝나지 않은 회차가 둘 이상일 때만 회차를 고르게 한다 */
  rounds: SelectableRound[];
  /** 종목 전체에 나오는 단계. 둘 이상일 때만 단계를 고르게 한다 */
  stages: string[];
  /** 페이지 생성일. 브라우저가 오늘 날짜를 알기 전까지 기준으로 쓴다 */
  renderedOn: IsoDate;
}

/** 선택지 값: 전체 또는 회차 키·단계 이름. undefined는 아직 안 고름 */
type Pick = string | undefined;
const ALL = "all";

const BUTTON = "inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold";

/**
 * 받을 범위(회차·단계)를 먼저 고르게 하고, 고른 범위의 구독 버튼·주소·파일을 연다.
 * 기본값을 '전체'로 두면 필기만, 2회만 필요한 사람도 모든 일정을 구독하게 되므로 처음에는 고르지 않은 상태로 둔다.
 * 고를 것이 없는 줄(회차나 단계가 하나뿐)은 감추고 전체로 본다.
 */
export function SubscribeOptions({ slug, qualificationName, rounds: allRounds, stages, renderedOn }: SubscribeOptionsProps) {
  // 페이지는 하루 한 번 만들어지므로, 그사이 끝난 회차는 브라우저의 오늘 날짜로 뺀다
  const rounds = selectableRounds(allRounds, useSeoulToday() ?? renderedOn);
  const [roundPick, setRoundPick] = useState<Pick>(undefined);
  const [stagePick, setStagePick] = useState<Pick>(undefined);

  const pickedRound = rounds.find((round) => round.key === roundPick);
  const stageChoices = pickedRound ? pickedRound.stages : stages;
  const showsRounds = rounds.length > 1;
  const showsStages = stageChoices.length > 1;
  const isReady = (!showsRounds || roundPick !== undefined) && (!showsStages || stagePick !== undefined);

  function pickRound(next: string) {
    setRoundPick(next);
    // 고른 회차에 없는 단계를 골라 두었으면 다시 고르게 한다
    const nextStages = rounds.find((round) => round.key === next)?.stages ?? stages;
    if (stagePick !== undefined && stagePick !== ALL && !nextStages.includes(stagePick)) setStagePick(undefined);
  }

  const scope: FeedScope = {
    roundKey: showsRounds && roundPick !== ALL ? (roundPick ?? null) : null,
    stage: showsStages && stagePick !== ALL ? (stagePick ?? null) : null,
  };
  const shortRoundLabels = shortLabelsOf(rounds);

  return (
    <div className="space-y-3">
      {(showsRounds || showsStages) && (
        <div className="space-y-3">
          <p className="text-sm font-semibold">어떤 일정을 받을까요?</p>
          {showsRounds && (
            <RadioChips
              label="회차"
              value={roundPick}
              onChange={pickRound}
              options={[{ value: ALL, label: "전체" }, ...rounds.map((round) => ({ value: round.key, label: shortRoundLabels.get(round.key)! }))]}
            />
          )}
          {showsStages && (
            <RadioChips
              label="단계"
              value={stagePick}
              onChange={setStagePick}
              options={[{ value: ALL, label: "전체" }, ...stageChoices.map((stage) => ({ value: stage, label: stage }))]}
            />
          )}
        </div>
      )}
      {isReady ? <FeedActions path={feedPathOf(slug, scope)} fileName={feedFileNameOf(qualificationName, scope)} /> : <PendingActions />}
    </div>
  );
}

/** 회차가 모두 같은 해면 "제2회", 해가 섞이면 "2027년 제1회" */
function shortLabelsOf(rounds: SelectableRound[]): Map<string, string> {
  const years = new Set(rounds.map((round) => round.key.split("-")[0]));
  return new Map(rounds.map((round) => [round.key, years.size > 1 ? round.label : round.label.replace(/^\d+년 /, "")]));
}

function RadioChips({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: Pick;
  onChange: (next: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span aria-hidden className="w-8 shrink-0 text-xs font-semibold text-sub">
        {label}
      </span>
      {options.map((option) => {
        const isPicked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isPicked}
            onClick={() => onChange(option.value)}
            className={`press rounded-full px-3 py-1.5 text-sm font-semibold ${
              isPicked ? "bg-brand-soft text-brand-strong shadow-[0_0_0_1.5px_var(--color-brand)]" : "bg-white text-ink/70 shadow-[0_0_0_1px_var(--color-line)] hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function FeedActions({ path, fileName }: { path: string; fileName: string }) {
  const url = `${SITE.url}${path}`;
  const webcalUrl = url.replace(/^https?:\/\//, "webcal://");
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <a href={webcalUrl} className={`press ${BUTTON} bg-brand text-white hover:bg-brand-strong`}>
          캘린더 구독
        </a>
        <a href={path} download={fileName} className={`press ${BUTTON} bg-canvas text-ink hover:bg-line`}>
          .ics 파일 받기
        </a>
      </div>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-canvas px-3 py-1.5 text-xs">{url}</code>
        <CopyButton text={url} />
      </div>
    </>
  );
}

/** 범위를 고르기 전: 버튼 자리는 지키되 누를 수 없게 (고르면 레이아웃이 흔들리지 않는다) */
function PendingActions() {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled className={`${BUTTON} cursor-not-allowed bg-canvas text-sub`}>
          캘린더 구독
        </button>
        <button type="button" disabled className={`${BUTTON} cursor-not-allowed bg-canvas text-sub`}>
          .ics 파일 받기
        </button>
      </div>
      <p className="rounded-lg bg-canvas px-3 py-1.5 text-xs text-sub">위에서 받을 일정을 고르면 구독 주소가 나와요.</p>
    </>
  );
}
