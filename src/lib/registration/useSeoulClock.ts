"use client";

import { useEffect, useState } from "react";
import type { IsoDate } from "../data/types";
import { TIME_ZONE } from "../schedule/date";
import type { SeoulClock } from "./opening";

const SEOUL_PARTS = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function seoulClockOf(instant: Date): SeoulClock {
  const part = (type: Intl.DateTimeFormatPartTypes) => SEOUL_PARTS.formatToParts(instant).find((p) => p.type === type)?.value ?? "00";
  return { date: `${part("year")}-${part("month")}-${part("day")}` as IsoDate, minutes: Number(part("hour")) * 60 + Number(part("minute")) };
}

/** 카운트다운이 분 단위라 30초마다 다시 잰다 */
const TICK_MS = 30_000;

/** 서울 기준 지금(날짜·분). 서버에서 그린 첫 화면과 어긋나지 않게 마운트 뒤에만 값이 생긴다 */
export function useSeoulClock(): SeoulClock | null {
  const [clock, setClock] = useState<SeoulClock | null>(null);
  useEffect(() => {
    const tick = () => setClock(seoulClockOf(new Date()));
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, TICK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);
  return clock;
}
