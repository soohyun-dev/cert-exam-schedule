import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import type { YearSchedule } from "../data/repository";
import { normalizeProfessionalRounds, normalizeRounds, parseScheduleJson } from "../data/schedule";
import { examFaqs, MAX_SCHEDULE_LINES } from "./faq";

const electricRounds = normalizeRounds(parseScheduleJson(readFixture("schd-2026-T-jm1150.json")).items);
const laborRounds = normalizeProfessionalRounds(parseScheduleJson(readFixture("schd-2026-S-jm9500.json")).items);

const yearOf = (year: number, rounds: YearSchedule["rounds"], isUnavailable = false): YearSchedule => ({ year, rounds, isUnavailable });
const questions = (faqs: ReturnType<typeof examFaqs>) => faqs.map((f) => f.question);

describe("examFaqs", () => {
  it("국가기술자격: 횟수·원서접수·시험일·합격발표·접수처 질문을 만든다", () => {
    const faqs = examFaqs("전기기사", [yearOf(2026, electricRounds)], null);
    expect(questions(faqs)).toEqual([
      "전기기사 2026년 시험은 몇 번 있나요?",
      "전기기사 2026년 원서접수 기간은 언제인가요?",
      "전기기사 2026년 시험일은 언제인가요?",
      "전기기사 2026년 합격자 발표는 언제인가요?",
      "전기기사 원서접수는 어디서 하나요?",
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
    expect(questions(examFaqs("전기기사", [yearOf(2026, [], true)], null))).toEqual(["전기기사 원서접수는 어디서 하나요?"]);
  });

  it("회차가 많은 상시 시험은 일정 줄을 상한까지만 쓰고 회차표로 안내한다", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ ...electricRounds[0], round: i + 1 }));
    const exams = examFaqs("제빵기능사", [yearOf(2026, many)], null).find((f) => f.question.includes("시험일"))!.answerLines;
    expect(exams).toHaveLength(MAX_SCHEDULE_LINES + 1);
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
