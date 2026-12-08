import type { ExamRound, IsoDate, Period } from "../data/types";
import { daysBetween } from "./date";

export type Badge = "접수 예정" | "접수 중" | "마감" | "시험 완료";
export type Stage = "필기" | "실기";

export interface RoundStatus {
  badge: Badge;
  /** 배지가 가리키는 단계. 시험 완료면 null */
  stage: Stage | null;
  /** 추가(빈자리) 접수 기간 중이면 true */
  extra?: boolean;
}

interface StagePlan {
  stage: Stage;
  regs: { period: Period; extra: boolean }[];
  exam: Period | null;
}

function stagesOf(r: ExamRound): StagePlan[] {
  const stages: StagePlan[] = [];
  const writtenRegs = [
    ...(r.writtenReg ? [{ period: r.writtenReg, extra: false }] : []),
    ...(r.writtenRegExtra ? [{ period: r.writtenRegExtra, extra: true }] : []),
  ];
  if (writtenRegs.length || r.writtenExam) stages.push({ stage: "필기", regs: writtenRegs, exam: r.writtenExam });
  if (r.practicalReg || r.practicalExam) {
    stages.push({ stage: "실기", regs: r.practicalReg ? [{ period: r.practicalReg, extra: false }] : [], exam: r.practicalExam });
  }
  return stages;
}

const within = (p: Period, today: IsoDate) => p.start <= today && today <= p.end;

/**
 * 회차의 현재 상태. 날짜는 모두 서울 기준이며 기간의 시작일·마감일을 포함한다.
 * (마감일 당일까지 "접수 중", 다음 날 0시부터 "마감")
 */
export function getRoundStatus(round: ExamRound, today: IsoDate): RoundStatus {
  const stages = stagesOf(round);

  for (const s of stages) {
    const open = s.regs.find((reg) => within(reg.period, today));
    if (open) return { badge: "접수 중", stage: s.stage, ...(open.extra ? { extra: true } : {}) };
  }

  for (const s of stages) {
    const firstRegStart = s.regs.length ? s.regs.reduce((min, r) => (r.period.start < min ? r.period.start : min), s.regs[0].period.start) : null;
    const lastRegEnd = s.regs.length ? s.regs.reduce((max, r) => (r.period.end > max ? r.period.end : max), s.regs[0].period.end) : null;
    const stageEnd = s.exam?.end ?? lastRegEnd;
    if (!stageEnd || today > stageEnd) continue; // 이 단계는 끝났다

    if (firstRegStart && today < firstRegStart) return { badge: "접수 예정", stage: s.stage };
    return { badge: "마감", stage: s.stage };
  }

  return { badge: "시험 완료", stage: null };
}

export interface ScheduleEvent {
  date: IsoDate;
  label: string;
  round: ExamRound;
}

/** 회차의 주요 날짜를 시간순으로 */
export function roundEvents(r: ExamRound): ScheduleEvent[] {
  const ev: ScheduleEvent[] = [];
  const push = (date: IsoDate | undefined | null, label: string) => {
    if (date) ev.push({ date, label, round: r });
  };
  push(r.writtenReg?.start, "필기 원서접수 시작");
  push(r.writtenReg?.end, "필기 원서접수 마감");
  push(r.writtenRegExtra?.start, "필기 추가접수 시작");
  push(r.writtenRegExtra?.end, "필기 추가접수 마감");
  push(r.writtenExam?.start, "필기시험 시작");
  push(r.writtenPass, "필기 합격발표");
  push(r.practicalReg?.start, "실기 원서접수 시작");
  push(r.practicalReg?.end, "실기 원서접수 마감");
  push(r.practicalExam?.start, "실기시험 시작");
  push(r.finalPass, "최종 합격발표");
  return ev.sort((a, b) => a.date.localeCompare(b.date));
}

/** 오늘 포함, 가장 가까운 다음 일정과 남은 일수 */
export function getNextEvent(rounds: ExamRound[], today: IsoDate): (ScheduleEvent & { days: number }) | null {
  let best: ScheduleEvent | null = null;
  for (const r of rounds) {
    for (const e of roundEvents(r)) {
      if (e.date >= today && (!best || e.date < best.date)) best = e;
    }
  }
  return best ? { ...best, days: daysBetween(today, best.date) } : null;
}
