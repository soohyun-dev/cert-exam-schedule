import { describe, expect, it } from "vitest";
import { addCertificate, parseCertificates, removeCertificate, type Certificate } from "./certificates";
import { highestHeld, nextStepsOf } from "./nextSteps";

const cert = (name: string, grade: Certificate["grade"], year: number): Certificate => ({ slug: name, name, grade, year });

describe("certificates", () => {
  it("깨진 저장값은 빈 목록, 이상한 항목은 뺀다", () => {
    expect(parseCertificates("{oops")).toEqual([]);
    expect(parseCertificates(JSON.stringify([cert("전기기능사", "기능사", 2024), { slug: 1 }]))).toHaveLength(1);
  });

  it("최근 순으로 넣고, 같은 종목은 연도만 바꾼다", () => {
    const list = addCertificate(addCertificate([], cert("전기기능사", "기능사", 2023)), cert("전기기사", "기사", 2025));
    expect(list.map((c) => c.name)).toEqual(["전기기사", "전기기능사"]);
    const updated = addCertificate(list, cert("전기기능사", "기능사", 2026));
    expect(updated.map((c) => `${c.name}${c.year}`)).toEqual(["전기기능사2026", "전기기사2025"]);
    expect(removeCertificate(updated, "전기기사")).toHaveLength(1);
  });
});

describe("nextSteps", () => {
  it("가장 높은 등급 (전문자격은 셈하지 않음)", () => {
    expect(highestHeld([cert("전기기능사", "기능사", 2023), cert("전기기사", "기사", 2025), cert("세무사", "전문자격", 2020)])).toBe("기사");
    expect(highestHeld([cert("세무사", "전문자격", 2020)])).toBeNull();
  });

  it("기능사: 산업기사(1년) → 기사(3년) → 기능장·기술사(7년)", () => {
    expect(nextStepsOf("기능사").map((s) => `${s.target}${s.clauseNo}:${s.years}`)).toEqual(["산업기사1:1", "기사2:3", "기능장3:7", "기술사3:7"]);
  });

  it("기사: 기술사 1호(4년)", () => {
    expect(nextStepsOf("기사").map((s) => `${s.target}${s.clauseNo}:${s.years}`)).toEqual(["기술사1:4"]);
  });
});
