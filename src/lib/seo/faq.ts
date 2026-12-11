import type { AcquisitionInfo, StageLine } from "../info/acquisition";
import type { YearSchedule } from "../data/repository";
import type { ExamRound, QualificationCategory } from "../data/types";
import { formatShortDate, formatShortPeriod } from "../schedule/date";
import { stagesOf } from "../schedule/stages";
import { formatCount, formatRate } from "../stats/format";
import { passRate } from "../stats/ranking";
import type { YearCounts } from "../stats/types";
import { roundNameOf } from "../schedule/roundName";
import { CONTINUOUS_MIN_ROUNDS } from "../schedule/season";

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
/** 상시 시험 종목(회차 수십 개)은 더 줄인다: 질문이 많아 페이지 무게 상한(40KB)에 닿음. 전체는 바로 위 회차표에 있다 */
export const CONTINUOUS_SCHEDULE_LINES = 4;

/*
 * 수험생이 실제로 많이 묻는 말(자격증 커뮤니티·검색 조사, 2026-12)에 맞춘 질문:
 * "실기 접수 언제", "추가접수·빈자리 접수", "원서접수 시간 몇 시", "필기 면제 기간", "내년 일정 언제 나와요".
 * 답은 스냅샷 데이터 또는 큐넷 공고에 적힌 규칙만 쓴다.
 */

/** 국가기술자격 시행계획 공고의 접수 시각 (회차 공고로 다시 확인하게 안내) */
const TECHNICAL_REGISTRATION_HOURS = "큐넷 공고 기준 보통 접수 첫날 10시부터 마지막 날 18시까지입니다. 정확한 시각은 회차 공고에서 확인하세요.";
/** 국가기술자격 필기시험 면제 규칙 (큐넷 공고: 필기 합격자 발표일부터 2년) */
const WRITTEN_EXEMPTION_LINES = [
  "필기 합격자 발표일부터 2년 동안 필기가 면제되어 그 사이 실기에 바로 응시할 수 있습니다(큐넷 공고 기준).",
  "만료일은 큐넷 필기시험 면제기간 조회에서 확인하세요.",
];
const EXTRA_REGISTRATION_NOTE = "추가접수(빈자리 접수)는 정기 접수 뒤 남은 자리가 있을 때 받는 기간입니다.";
const TECHNICAL_NEXT_YEAR_NOTE = "국가기술자격은 보통 전년도 12월에 다음 해 일정을 공고합니다.";

const isContinuous = (rounds: ExamRound[]) => rounds.length >= CONTINUOUS_MIN_ROUNDS;

const REFERENCE_NOTICE = "이 페이지는 큐넷 공고를 모아 보여 주는 참고용이니, 마감 시각과 응시자격은 큐넷 공고 원문에서 확인하세요.";

/**
 * 종목 페이지 FAQ. 일정이 있는 가장 늦은 해(연말이면 다음 해 공고)를 기준으로,
 * 데이터에 있는 사실만 문장으로 만든다. "다음 일정"처럼 오늘 날짜에 따라 바뀌는 표현은 쓰지 않는다
 * (페이지는 빌드 때 만들어지고 하루 이상 그대로일 수 있음).
 */
export function examFaqs(
  name: string,
  years: YearSchedule[],
  stats: FaqStats | null,
  aliases: string[] = [],
  category: QualificationCategory = "T",
  acquisition: AcquisitionInfo | null = null,
): FaqItem[] {
  const target = targetYear(years);
  const isTechnical = category === "T";
  return [
    ...(target ? scheduleFaqs(name, target) : []),
    ...(target ? extraRegistrationFaq(name, target) : []),
    ...nextYearFaq(name, years, target, isTechnical),
    ...(target && aliases.length > 0 ? [aliasFaq(name, aliases, target)] : []),
    { question: `${name} 원서접수는 어디서 하나요?`, answerLines: [REGISTRATION_PLACE, REFERENCE_NOTICE] },
    ...(isTechnical ? [{ question: `${name} 원서접수 시간은 몇 시부터 몇 시까지인가요?`, answerLines: [TECHNICAL_REGISTRATION_HOURS] }] : []),
    ...(isTechnical && target && hasWrittenAndPractical(target) ? [writtenExemptionFaq(name)] : []),
    ...(stats ? passRateFaq(name, stats) : []),
    ...(acquisition ? acquisitionFaqs(name, acquisition) : []),
  ];
}

const CHANGE_NOTICE_LINE = "과목·시험 방법 변경 안내가 있으니 큐넷 종목 안내에서 적용 시기를 확인하세요.";

/** 시험 과목 (공단 종목별 자격정보 원문 그대로). 합격 기준은 본문 섹션에만 둔다: FAQ 구조화 데이터까지 세 벌이 되면 상시 시험 종목 페이지가 무게 상한을 넘음 */
function acquisitionFaqs(name: string, info: AcquisitionInfo): FaqItem[] {
  const linesOf = (lines: StageLine[] | undefined) => (lines ?? []).map((line) => (line.stage ? `${line.stage}: ${line.text}` : line.text));
  const notice = info.hasChangeNotice ? [CHANGE_NOTICE_LINE] : [];
  return [
    { question: `${name} 시험 과목은 무엇인가요?`, answerLines: [...linesOf(info.시험과목), ...notice] },
  ].filter((faq) => faq.answerLines.length > 0);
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
    ...registrationFaqs(name, year, rounds),
    { question: `${name} ${year}년 시험일은 언제인가요?`, answerLines: capLines(rounds.flatMap(examLines), rounds) },
    { question: `${name} ${year}년 합격자 발표는 언제인가요?`, answerLines: capLines(rounds.flatMap(passLines), rounds) },
  ];
  return candidates.filter((faq) => faq.answerLines.length > 0);
}

/** 줄임말로 찾는 사람을 위한 질문 (예: "정처기 시험일정은 언제인가요?") */
function aliasFaq(name: string, [alias, ...others]: string[], { year, rounds }: YearSchedule): FaqItem {
  const also = others.length > 0 ? `(${others.join("·")})` : "";
  const intro = `${alias}${also}${topicParticle(alias)} ${name}${objectParticle(name)} 줄여 부르는 말입니다.`;
  const schedule = rounds.length > 0 ? capLines(rounds.flatMap(examLines), rounds) : [`아직 ${year}년 일정이 공고되지 않았습니다.`];
  return { question: `${alias} ${year}년 시험일정은 언제인가요?`, answerLines: [intro, ...schedule] };
}

/** 마지막 글자에 받침이 있는지 (한글이 아니면 받침 없음으로 본다) */
function hasFinalConsonant(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}
const topicParticle = (word: string) => (hasFinalConsonant(word) ? "은" : "는");
const objectParticle = (word: string) => (hasFinalConsonant(word) ? "을" : "를");

/** 회차들의 일정 줄을 상한까지만 (상시 시험은 더 짧게) */
function capLines(lines: string[], rounds: ExamRound[]): string[] {
  const limit = isContinuous(rounds) ? CONTINUOUS_SCHEDULE_LINES : MAX_SCHEDULE_LINES;
  if (lines.length <= limit) return lines;
  return [...lines.slice(0, limit), `외 ${lines.length - limit}건은 위 회차별 일정표에서 확인하세요.`];
}

const roundLabel = (round: ExamRound) => roundNameOf(round.round);

function registrationLines(round: ExamRound, stageLabel?: string): string[] {
  return stagesOf(round)
    .filter((stage) => stageLabel === undefined || stage.label === stageLabel)
    .flatMap((stage) =>
      stage.registrations.filter((r) => !r.isExtra).map((r) => `${roundLabel(round)} ${r.label}: ${formatShortPeriod(r.period)}`),
    );
}

/** 접수하는 단계 이름들 (시험 순서). 예: ["필기", "실기"] */
function registeringStagesOf(rounds: ExamRound[]): string[] {
  return [...new Set(rounds.flatMap((round) => stagesOf(round).filter((stage) => stage.registrations.length > 0).map((stage) => stage.label)))];
}

/**
 * 단계가 둘 이상이면 "실기 원서접수는 언제" 처럼 단계마다 묻는다 (수험생은 보통 자기 단계만 찾음).
 * 상시 시험(회차 수십 개)은 질문마다 일정 줄이 붙어 페이지가 무거워지므로 하나로 묻는다.
 */
function registrationFaqs(name: string, year: number, rounds: ExamRound[]): FaqItem[] {
  const stages = registeringStagesOf(rounds);
  if (stages.length < 2 || isContinuous(rounds)) {
    return [{ question: `${name} ${year}년 원서접수 기간은 언제인가요?`, answerLines: capLines(rounds.flatMap((round) => registrationLines(round)), rounds) }];
  }
  return stages.map((stage) => ({
    question: `${name} ${year}년 ${stage} 원서접수 기간은 언제인가요?`,
    answerLines: capLines(rounds.flatMap((round) => registrationLines(round, stage)), rounds),
  }));
}

function extraRegistrationLines(round: ExamRound): string[] {
  return stagesOf(round).flatMap((stage) =>
    stage.registrations.filter((r) => r.isExtra).map((r) => `${roundLabel(round)} ${r.label}: ${formatShortPeriod(r.period)}`),
  );
}

/** 추가접수 기간 모음 (상시 시험은 회차표로 충분하고 페이지 무게 때문에 뺀다) */
function extraRegistrationFaq(name: string, { year, rounds }: YearSchedule): FaqItem[] {
  if (isContinuous(rounds)) return [];
  const lines = rounds.flatMap(extraRegistrationLines);
  if (lines.length === 0) return [];
  return [{ question: `${name} ${year}년 추가접수(빈자리 접수)는 언제인가요?`, answerLines: [EXTRA_REGISTRATION_NOTE, ...capLines(lines, rounds)] }];
}

/** 기준 해 다음 해를 조회했는데 아직 비어 있으면: "내년 일정은 언제 나오나요?" */
function nextYearFaq(name: string, years: YearSchedule[], target: YearSchedule | null, isTechnical: boolean): FaqItem[] {
  if (!target || target.rounds.length === 0) return [];
  const next = years.find((y) => y.year === target.year + 1);
  if (!next || next.isUnavailable || next.rounds.length > 0) return [];
  const pending = `${next.year}년 일정은 아직 공고되지 않았습니다. 공고되면 이 페이지에 자동으로 반영됩니다.`;
  return [{ question: `${name} ${next.year}년 시험일정은 언제 나오나요?`, answerLines: isTechnical ? [pending, TECHNICAL_NEXT_YEAR_NOTE] : [pending] }];
}

function hasWrittenAndPractical({ rounds }: YearSchedule): boolean {
  const stages = new Set(rounds.flatMap((round) => stagesOf(round).map((stage) => stage.label)));
  return stages.has("필기") && stages.has("실기");
}

function writtenExemptionFaq(name: string): FaqItem {
  return { question: `${name} 필기 합격하면 실기는 언제까지 볼 수 있나요?`, answerLines: WRITTEN_EXEMPTION_LINES };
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
