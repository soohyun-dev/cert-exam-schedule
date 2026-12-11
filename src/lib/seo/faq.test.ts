import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import type { YearSchedule } from "../data/repository";
import { normalizeProfessionalRounds, normalizeRounds, parseScheduleJson } from "../data/schedule";
import { CONTINUOUS_SCHEDULE_LINES, examFaqs, MAX_SCHEDULE_LINES } from "./faq";

const electricRounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const laborRounds = normalizeProfessionalRounds(parseScheduleJson(readFixture("schd-2026-S-jm9500.json")).items);

const yearOf = (year: number, rounds: YearSchedule["rounds"], isUnavailable = false): YearSchedule => ({ year, rounds, isUnavailable });
const questions = (faqs: ReturnType<typeof examFaqs>) => faqs.map((f) => f.question);

describe("examFaqs", () => {
  it("국가기술자격: 횟수·단계별 접수·시험일·발표·추가접수·접수처·접수 시간·필기 면제 질문을 만든다", () => {
    const faqs = examFaqs("전기기사", [yearOf(2026, electricRounds)], null);
    expect(questions(faqs)).toEqual([
      "전기기사 2026년 시험은 몇 번 있나요?",
      "전기기사 2026년 필기 원서접수 기간은 언제인가요?",
      "전기기사 2026년 실기 원서접수 기간은 언제인가요?",
      "전기기사 2026년 시험일은 언제인가요?",
      "전기기사 2026년 합격자 발표는 언제인가요?",
      "전기기사 2026년 추가접수(빈자리 접수)는 언제인가요?",
      "전기기사 원서접수는 어디서 하나요?",
      "전기기사 원서접수 시간은 몇 시부터 몇 시까지인가요?",
      "전기기사 필기 합격하면 실기는 언제까지 볼 수 있나요?",
    ]);
    expect(faqs[0].answerLines).toEqual([`2026년에는 총 ${electricRounds.length}회 시행합니다.`]);
    expect(faqs[1].answerLines[0]).toMatch(/^제1회 필기 원서접수: \d+\.\d+\([일월화수목금토]\)~\d+\.\d+\([일월화수목금토]\)$/);
  });

  it("국가전문자격: 단계 이름(1차·2차…)과 최종 합격발표로 답한다", () => {
    const faqs = examFaqs("공인노무사", [yearOf(2026, laborRounds)], null);
    const exams = faqs.find((f) => f.question.includes("시험일"))!.answerLines;
    const passes = faqs.find((f) => f.question.includes("합격자 발표"))!.answerLines;
    const round = `제${laborRounds[0].round}회`;
    expect(exams.map((line) => line.split(":")[0])).toEqual([`${round} 1차 시험`, `${round} 2차 시험`, `${round} 3차 시험`]);
    expect(passes.at(-1)).toMatch(new RegExp(`^${round} 최종 합격발표: `));
  });

  it("다음 해 일정이 공고되면 다음 해를 기준으로 한다", () => {
    const next = electricRounds.map((r) => ({ ...r, year: 2027 }));
    const faqs = examFaqs("전기기사", [yearOf(2026, electricRounds), yearOf(2027, next)], null);
    expect(faqs[0].question).toBe("전기기사 2027년 시험은 몇 번 있나요?");
  });

  it("공고 전이면 미공고 안내, 조회 실패한 해는 일정 질문을 만들지 않는다", () => {
    expect(questions(examFaqs("전기기사", [yearOf(2026, [])], null))[0]).toBe("전기기사 2026년 시험일정은 나왔나요?");
    expect(questions(examFaqs("전기기사", [yearOf(2026, [], true)], null))).toEqual([
      "전기기사 원서접수는 어디서 하나요?",
      "전기기사 원서접수 시간은 몇 시부터 몇 시까지인가요?",
    ]);
  });

  it("단계별 접수 답에는 그 단계의 정기 접수만, 추가접수는 따로 모은다", () => {
    const faqs = examFaqs("전기기사", [yearOf(2026, electricRounds)], null);
    const practical = faqs.find((f) => f.question.includes("실기 원서접수 기간"))!.answerLines;
    expect(practical.every((line) => line.includes("실기") && !line.includes("추가"))).toBe(true);
    const extra = faqs.find((f) => f.question.includes("추가접수"))!.answerLines;
    expect(extra.slice(1).every((line) => line.includes("추가"))).toBe(true);
  });

  it("다음 해를 조회했는데 비어 있으면 '내년 일정은 언제 나오나요?'", () => {
    const faqs = examFaqs("전기기사", [yearOf(2026, electricRounds), yearOf(2027, [])], null);
    const next = faqs.find((f) => f.question === "전기기사 2027년 시험일정은 언제 나오나요?")!;
    expect(next.answerLines[0]).toMatch(/^2027년 일정은 아직 공고되지 않았습니다/);
    expect(questions(examFaqs("전기기사", [yearOf(2026, electricRounds), yearOf(2027, [], true)], null))).not.toContain("전기기사 2027년 시험일정은 언제 나오나요?");
  });

  it("국가전문자격은 국가기술자격 규칙(접수 시각·필기 면제)을 말하지 않는다", () => {
    const asked = questions(examFaqs("공인노무사", [yearOf(2026, laborRounds)], null, [], "S"));
    expect(asked.some((q) => q.includes("몇 시부터") || q.includes("필기 합격하면"))).toBe(false);
  });

  it("일정 줄은 상한까지만 (보통 종목 6줄)", () => {
    const six = Array.from({ length: 7 }, (_, i) => ({ ...electricRounds[0], round: i + 1 }));
    const exams = examFaqs("전기기사", [yearOf(2026, six)], null).find((f) => f.question.includes("시험일"))!.answerLines;
    expect(exams.length).toBeLessThanOrEqual(MAX_SCHEDULE_LINES + 1);
  });

  it("회차가 많은 상시 시험은 일정 줄을 더 짧게 쓰고 회차표로 안내한다", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ ...electricRounds[0], round: i + 1 }));
    const exams = examFaqs("제빵기능사", [yearOf(2026, many)], null).find((f) => f.question.includes("시험일"))!.answerLines;
    expect(exams).toHaveLength(CONTINUOUS_SCHEDULE_LINES + 1);
    expect(exams.at(-1)).toMatch(/^외 \d+건은 위 회차별 일정표에서 확인하세요\.$/);
  });

  it("응시 통계가 있으면 합격률 질문을 더한다 (응시자 0명인 단계는 뺀다)", () => {
    const stats = {
      year: 2025,
      written: { year: 2025, received: 1200, examinees: 1000, passed: 300 },
      practical: { year: 2025, received: 10, examinees: 0, passed: 0 },
    };
    const faq = examFaqs("전기기사", [], stats).at(-1)!;
    expect(faq.question).toBe("전기기사 합격률은 어느 정도인가요?");
    expect(faq.answerLines).toEqual(["2025년 기준입니다.", "필기 합격률 30.0% (응시 1,000명 중 300명 합격)"]);
  });

  it("줄임말이 있으면 줄임말로 묻는 질문을 더한다 (조사는 받침에 맞게)", () => {
    const faq = examFaqs("정보처리기사", [yearOf(2026, electricRounds)], null, ["정처기"]).find((f) => f.question.startsWith("정처기"))!;
    expect(faq.question).toBe("정처기 2026년 시험일정은 언제인가요?");
    expect(faq.answerLines[0]).toBe("정처기는 정보처리기사를 줄여 부르는 말입니다.");
    expect(faq.answerLines.length).toBeGreaterThan(1);

    const social = examFaqs("사회복지사 1급", [yearOf(2026, laborRounds)], null, ["사복1급"]).find((f) => f.question.startsWith("사복1급"))!;
    expect(social.answerLines[0]).toBe("사복1급은 사회복지사 1급을 줄여 부르는 말입니다.");
    expect(examFaqs("전기기사", [yearOf(2026, electricRounds)], null).some((f) => f.question.includes("줄여"))).toBe(false);
  });
});

describe("시험 과목 질문", () => {
  it("자격정보가 있으면 단계별 줄로 답하고, 변경 안내가 있으면 큐넷 확인을 덧붙임", () => {
    const faqs = examFaqs("전기기사", [], null, [], "T", {
      시험과목: [{ stage: "필기", text: "전기자기학" }, { stage: "실기", text: "전기설비설계 및 관리" }],
      합격기준: [{ stage: "", text: "60점 이상" }],
      hasChangeNotice: true,
    });
    expect(faqs.find((faq) => faq.question === "전기기사 시험 과목은 무엇인가요?")?.answerLines).toEqual([
      "필기: 전기자기학",
      "실기: 전기설비설계 및 관리",
      "과목·시험 방법 변경 안내가 있으니 큐넷 종목 안내에서 적용 시기를 확인하세요.",
    ]);
  });
});
