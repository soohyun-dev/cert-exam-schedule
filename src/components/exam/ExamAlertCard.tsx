"use client";

import { useState, useSyncExternalStore } from "react";
import { disableAppAlerts, enableAppAlerts, isAndroid, isAppAlertSupported, isInstalledApp, isIos, type EnableResult } from "@/lib/alerts/appAlerts";
import { useAlertSubscriptions } from "@/lib/alerts/useAlertSubscriptions";
import { feedPathOf } from "@/lib/calendar/feeds";
import type { ExamRound } from "@/lib/data/types";
import { roundKeyOf, selectableRounds } from "@/lib/planner/plan";
import { usePlans } from "@/lib/planner/usePlans";
import { useInstallMethod } from "@/lib/pwa/install";
import { roundTitleOf } from "@/lib/schedule/roundName";
import { useSeoulToday } from "@/lib/schedule/useSeoulToday";
import { SITE } from "@/lib/site";

/** 모바일 행동 바의 "알림 받기"가 내려오는 자리 */
export const EXAM_ALERT_ID = "alerts";

const PRIMARY = "press block w-full rounded-full bg-brand py-3 text-center text-sm font-bold text-white hover:bg-brand-strong";
const SECONDARY = "press block w-full rounded-full bg-canvas py-2.5 text-center text-sm font-semibold text-ink hover:bg-line";

type Device = "ios" | "android-app" | "android-browser" | "other";

function detectDevice(): Device {
  if (isIos()) return "ios";
  if (isAndroid() && isAppAlertSupported()) return isInstalledApp() ? "android-app" : "android-browser";
  return "other";
}

const noSubscribe = () => () => {};

interface ExamAlertCardProps {
  slug: string;
  qualificationName: string;
  rounds: ExamRound[];
}

/**
 * "이 시험 알림 받기": 다가오는 회차(플래너 목표가 있으면 그 회차)의 접수·시험·발표 알림을 한 번에.
 * 서버가 사람에게 보내는 방식(푸시 서버·이메일)은 원칙상 쓰지 않고, 기기마다 되는 방법을 앞에 둔다:
 * 아이폰은 캘린더 구독(알림 포함), 안드로이드는 설치한 앱의 알림, 그 밖은 캘린더 구독·파일.
 */
export function ExamAlertCard({ slug, qualificationName, rounds }: ExamAlertCardProps) {
  const today = useSeoulToday();
  const { plans } = usePlans();
  // 기기는 브라우저에서만 알 수 있다 (서버 HTML에선 null → 자리표시)
  const device = useSyncExternalStore(noSubscribe, detectDevice, () => null);

  if (!today || !device) return <div className="skeleton h-[196px] rounded-card" aria-hidden />;

  const choices = selectableRounds(rounds, today);
  const planned = choices.find((round) => roundKeyOf(round) === plans?.[slug]?.roundKey);
  const target = planned ?? choices[0] ?? null;
  const roundKey = target ? roundKeyOf(target) : null;
  const feedPath = feedPathOf(slug, { roundKey, stage: null });

  return (
    <section id={EXAM_ALERT_ID} aria-labelledby="alert-heading" className="scroll-mt-20 space-y-3 rounded-card bg-white p-5">
      <h2 id="alert-heading" className="text-lg font-bold">
        이 시험 알림 받기
      </h2>
      <p className="text-sm text-sub">
        {target
          ? `${roundTitleOf(target.year, target.round)} 원서접수 시작·마감, 시험 전날, 합격발표 날 아침에 알려 드려요.`
          : "다음 일정이 공고되면 자동으로 들어와요. 미리 받아 두세요."}
      </p>
      {device === "ios" && <IosActions feedPath={feedPath} />}
      {device === "android-app" && <AppAlertToggle subscription={{ slug, name: qualificationName, roundKey }} />}
      {device === "android-browser" && <InstallForAlerts feedPath={feedPath} />}
      {device === "other" && <CalendarActionsCompact feedPath={feedPath} />}
    </section>
  );
}

const webcalOf = (path: string) => `${SITE.url}${path}`.replace(/^https?:\/\//, "webcal://");

function IosActions({ feedPath }: { feedPath: string }) {
  return (
    <>
      <a href={webcalOf(feedPath)} className={PRIMARY}>
        아이폰 캘린더로 알림 받기
      </a>
      <p className="text-xs text-sub">구독 화면에서 &lsquo;알림 제거&rsquo;를 끄면 알림이 와요.</p>
    </>
  );
}

function CalendarActionsCompact({ feedPath }: { feedPath: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <a href={webcalOf(feedPath)} className={PRIMARY}>
        캘린더로 알림 받기
      </a>
      <a href={feedPath} download className={SECONDARY}>
        .ics 파일로 받기 (알림 포함)
      </a>
    </div>
  );
}

const ENABLE_FAILURE: Record<Exclude<EnableResult, "enabled">, string> = {
  denied: "알림 권한이 꺼져 있어요. 휴대폰 설정 → 앱 → 시험모아 → 알림에서 켜 주세요.",
  unsupported: "이 기기에서는 앱 알림을 켤 수 없어요. 아래 캘린더 파일로 받아 주세요.",
};

function AppAlertToggle({ subscription }: { subscription: { slug: string; name: string; roundKey: string | null } }) {
  const { subscriptions, subscribe, unsubscribe } = useAlertSubscriptions();
  const [failure, setFailure] = useState<string | null>(null);
  const isOn = subscriptions.some((item) => item.slug === subscription.slug && item.roundKey === subscription.roundKey);

  const turnOn = async () => {
    const result = await enableAppAlerts();
    if (result !== "enabled") return setFailure(ENABLE_FAILURE[result]);
    setFailure(null);
    subscribe(subscription);
  };
  const turnOff = () => {
    unsubscribe(subscription.slug);
    if (subscriptions.length <= 1) disableAppAlerts();
  };

  return (
    <>
      {isOn ? (
        <button type="button" onClick={turnOff} aria-pressed className={`${SECONDARY} text-brand-strong`}>
          ✓ 알림 받는 중 · 끄기
        </button>
      ) : (
        <button type="button" onClick={turnOn} aria-pressed={false} className={PRIMARY}>
          휴대폰 알림 켜기
        </button>
      )}
      {failure && <p className="text-xs text-bad">{failure}</p>}
      <p className="text-xs text-sub">알림 확인 시각은 휴대폰이 정해 조금 늦을 수 있어요. 앱을 열면 바로 확인해요.</p>
    </>
  );
}

function InstallForAlerts({ feedPath }: { feedPath: string }) {
  const { method } = useInstallMethod();
  return (
    <>
      {method.kind === "prompt" ? (
        <button type="button" onClick={() => method.install()} className={PRIMARY}>
          앱으로 설치하고 알림 받기
        </button>
      ) : (
        <p className="rounded-xl bg-canvas px-4 py-3 text-sm">크롬 메뉴(⋮) → &lsquo;홈 화면에 추가&rsquo;로 설치하면 휴대폰 알림을 받을 수 있어요.</p>
      )}
      <p className="text-xs text-sub">설치한 앱으로 이 페이지를 열고 &lsquo;휴대폰 알림 켜기&rsquo;를 누르면 돼요. 설치 없이 받으려면:</p>
      <a href={feedPath} download className={SECONDARY}>
        .ics 파일로 캘린더에 넣기 (알림 포함)
      </a>
    </>
  );
}
