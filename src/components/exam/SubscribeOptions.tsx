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
  /** 종목의 모든 회차. 오늘 기준 끝나지 않은 회차만 고르게 한다 */
  rounds: SelectableRound[];
  /** 페이지 생성일. 브라우저가 오늘 날짜를 알기 전까지 기준으로 쓴다 */
  renderedOn: IsoDate;
}

/** 단계 자리의 '그 회차 전체' */
const WHOLE_ROUND = "whole";

const BUTTON = "inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold";

/**
 * 수험생은 자기가 볼 회차 하나, 그중 필기나 실기만 필요하다. 그래서 회차 → 단계 순서로 고르게 하고
 * '전체 회차' 선택지는 두지 않는다(한 번에 받는 범위는 길어야 한 회차의 접수·필기·실기).
 * 고를 회차가 하나뿐이면 미리 골라 두고, 회차 안의 단계가 하나뿐이면 단계 줄은 감춘다.
 * 고를 회차가 없으면(올해 끝, 내년 미공고) 공고되면 자동으로 들어오는 종목 전체 구독을 안내한다.
 */
export function SubscribeOptions({ slug, qualificationName, rounds: allRounds, renderedOn }: SubscribeOptionsProps) {
  // 페이지는 하루 한 번 만들어지므로, 그사이 끝난 회차는 브라우저의 오늘 날짜로 뺀다
  const rounds = selectableRounds(allRounds, useSeoulToday() ?? renderedOn);
  const [roundPick, setRoundPick] = useState<string | undefined>(undefined);
  const [stagePick, setStagePick] = useState<string | undefined>(undefined);

  if (rounds.length === 0) return <AwaitingAnnouncement slug={slug} qualificationName={qualificationName} />;

  const round = rounds.length === 1 ? rounds[0] : rounds.find((candidate) => candidate.key === roundPick);
  const showsStages = (round?.stages.length ?? 0) > 1;
  const isReady = round !== undefined && (!showsStages || stagePick !== undefined);

  function pickRound(next: string) {
    setRoundPick(next);
    // 고른 회차에 없는 단계를 골라 두었으면 다시 고르게 한다
    const nextStages = rounds.find((candidate) => candidate.key === next)?.stages ?? [];
    if (stagePick !== undefined && stagePick !== WHOLE_ROUND && !nextStages.includes(stagePick)) setStagePick(undefined);
  }

  const shortRoundLabels = shortLabelsOf(rounds);
  return (
    <div className="space-y-3">
      <div className="space-y-3">
        <p className="text-sm font-semibold">어느 회차, 어떤 시험을 받을까요?</p>
        <RadioChips
          label="회차"
          value={round?.key}
          onChange={pickRound}
          options={rounds.map((candidate) => ({ value: candidate.key, label: shortRoundLabels.get(candidate.key)! }))}
        />
        {round && showsStages && (
          <RadioChips
            label="시험"
            value={stagePick}
            onChange={setStagePick}
            options={[...round.stages.map((stage) => ({ value: stage, label: stage })), { value: WHOLE_ROUND, label: "회차 전체" }]}
          />
        )}
      </div>
      {isReady ? (
        <FeedLinks slug={slug} qualificationName={qualificationName} scope={{ roundKey: round.key, stage: showsStages && stagePick !== WHOLE_ROUND ? stagePick! : null }} />
      ) : (
        <PendingActions />
      )}
    </div>
  );
}

/** 고를 회차가 없을 때: 종목 전체를 구독해 두면 다음 일정이 공고되는 대로 캘린더에 들어온다 */
function AwaitingAnnouncement({ slug, qualificationName }: { slug: string; qualificationName: string }) {
  return (
    <div className="space-y-3">
      <p className="rounded-lg bg-info-soft px-3 py-2 text-sm text-ink">
        지금 고를 수 있는 회차가 없어요. 구독해 두면 다음 일정이 공고되는 대로 캘린더에 자동으로 들어옵니다.
      </p>
      <FeedLinks slug={slug} qualificationName={qualificationName} scope={{ roundKey: null, stage: null }} />
    </div>
  );
}

function FeedLinks({ slug, qualificationName, scope }: { slug: string; qualificationName: string; scope: FeedScope }) {
  return <FeedActions path={feedPathOf(slug, scope)} fileName={feedFileNameOf(qualificationName, scope)} />;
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
  value: string | undefined;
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
