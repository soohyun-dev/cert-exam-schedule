import type { YearSchedule } from "../data/repository";
import type { ExamRound } from "../data/types";
import { formatShortDate, formatShortPeriod } from "../schedule/date";
import { stagesOf } from "../schedule/stages";
import { formatCount, formatRate } from "../stats/format";
import { passRate } from "../stats/ranking";
import type { YearCounts } from "../stats/types";
import { roundNameOf } from "../schedule/roundName";

/** 종목 페이지 자주 묻는 질문 하나. 답은 줄 단위(화면은 목록, 구조화 데이터는 줄바꿈으로 잇는다) */
export interface FaqItem {
  question: string;
  answerLines: string[];
}

/** 합격률 답변에 쓰는 응시 통계 (국가기술자격만 있음) */
export interface FaqStats {
  year: number;
  written: YearCounts | null;
  practical: YearCounts | null;
}

const REGISTRATION_PLACE = "원서접수와 수험표 출력, 합격자 확인은 모두 큐넷(q-net.or.kr)에서 합니다.";
/**
 * 답변 한 개의 일정 줄 상한. 상시 시험 종목은 회차가 수십 개라 전부 쓰면 페이지가 수십 KB 커진다
 * (화면·페이로드·구조화 데이터에 세 번 들어감). 넘으면 앞부분만 쓰고 회차표로 안내한다.
 */
export const MAX_SCHEDULE_LINES = 6;

const REFERENCE_NOTICE = "이 페이지는 큐넷 공고를 모아 보여 주는 참고용이니, 마감 시각과 응시자격은 큐넷 공고 원문에서 확인하세요.";

/**
 * 종목 페이지 FAQ. 일정이 있는 가장 늦은 해(연말이면 다음 해 공고)를 기준으로,
 * 데이터에 있는 사실만 문장으로 만든다. "다음 일정"처럼 오늘 날짜에 따라 바뀌는 표현은 쓰지 않는다
 * (페이지는 빌드 때 만들어지고 하루 이상 그대로일 수 있음).
 */
export function examFaqs(name: string, years: YearSchedule[], stats: FaqStats | null, aliases: string[] = []): FaqItem[] {
  const target = targetYear(years);
  return [
    ...(target ? scheduleFaqs(name, target) : []),
    ...(target && aliases.length > 0 ? [aliasFaq(name, aliases, target)] : []),
    { question: `${name} 원서접수는 어디서 하나요?`, answerLines: [REGISTRATION_PLACE, REFERENCE_NOTICE] },
    ...(stats ? passRateFaq(name, stats) : []),
  ];
}

/** 일정이 있는 가장 늦은 해. 없으면 조회에 성공한 가장 이른 해(미공고 안내용), 그것도 없으면 null */
function targetYear(years: YearSchedule[]): YearSchedule | null {
  const announced = years.filter((y) => y.rounds.length > 0);
  if (announced.length > 0) return announced.reduce((latest, y) => (y.year > latest.year ? y : latest));
  return years.find((y) => !y.isUnavailable) ?? null;
}

function scheduleFaqs(name: string, { year, rounds }: YearSchedule): FaqItem[] {
  if (rounds.length === 0) {
    return [
      {
        question: `${name} ${year}년 시험일정은 나왔나요?`,
        answerLines: [`아직 ${year}년 일정이 공고되지 않았습니다. 큐넷 공고를 매일 확인해 나오는 대로 반영합니다.`],
      },
    ];
  }
  const candidates: FaqItem[] = [
    { question: `${name} ${year}년 시험은 몇 번 있나요?`, answerLines: [`${year}년에는 총 ${rounds.length}회 시행합니다.`] },
    { question: `${name} ${year}년 원서접수 기간은 언제인가요?`, answerLines: capLines(rounds.flatMap(registrationLines)) },
    { question: `${name} ${year}년 시험일은 언제인가요?`, answerLines: capLines(rounds.flatMap(examLines)) },
    { question: `${name} ${year}년 합격자 발표는 언제인가요?`, answerLines: capLines(rounds.flatMap(passLines)) },
  ];
  return candidates.filter((faq) => faq.answerLines.length > 0);
}

/** 줄임말로 찾는 사람을 위한 질문 (예: "정처기 시험일정은 언제인가요?") */
function aliasFaq(name: string, [alias, ...others]: string[], { year, rounds }: YearSchedule): FaqItem {
  const also = others.length > 0 ? `(${others.join("·")})` : "";
  const intro = `${alias}${also}${topicParticle(alias)} ${name}${objectParticle(name)} 줄여 부르는 말입니다.`;
  const schedule = rounds.length > 0 ? capLines(rounds.flatMap(examLines)) : [`아직 ${year}년 일정이 공고되지 않았습니다.`];
  return { question: `${alias} ${year}년 시험일정은 언제인가요?`, answerLines: [intro, ...schedule] };
}

/** 마지막 글자에 받침이 있는지 (한글이 아니면 받침 없음으로 본다) */
function hasFinalConsonant(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}
const topicParticle = (word: string) => (hasFinalConsonant(word) ? "은" : "는");
const objectParticle = (word: string) => (hasFinalConsonant(word) ? "을" : "를");

function capLines(lines: string[]): string[] {
  if (lines.length <= MAX_SCHEDULE_LINES) return lines;
  const rest = lines.length - MAX_SCHEDULE_LINES;
  return [...lines.slice(0, MAX_SCHEDULE_LINES), `외 ${rest}건은 위 회차별 일정표에서 확인하세요.`];
}

const roundLabel = (round: ExamRound) => roundNameOf(round.round);

function registrationLines(round: ExamRound): string[] {
  return stagesOf(round).flatMap((stage) =>
    stage.registrations.map((r) => `${roundLabel(round)} ${r.label}: ${formatShortPeriod(r.period)}`),
  );
}

function examLines(round: ExamRound): string[] {
  return stagesOf(round).flatMap((stage) => (stage.exam ? [`${roundLabel(round)} ${stage.examLabel}: ${formatShortPeriod(stage.exam)}`] : []));
}

function passLines(round: ExamRound): string[] {
  return stagesOf(round).flatMap((stage) => (stage.pass ? [`${roundLabel(round)} ${stage.passLabel}: ${formatShortDate(stage.pass)}`] : []));
}

function passRateFaq(name: string, stats: FaqStats): FaqItem[] {
  const lines = [countsLine("필기", stats.written), countsLine("실기", stats.practical)].filter((line): line is string => line !== null);
  if (lines.length === 0) return [];
  return [{ question: `${name} 합격률은 어느 정도인가요?`, answerLines: [`${stats.year}년 기준입니다.`, ...lines] }];
}

function countsLine(kind: string, counts: YearCounts | null): string | null {
  const rate = passRate(counts);
  if (!counts || rate === null) return null;
  return `${kind} 합격률 ${formatRate(rate)} (응시 ${formatCount(counts.examinees)} 중 ${formatCount(counts.passed)} 합격)`;
}
