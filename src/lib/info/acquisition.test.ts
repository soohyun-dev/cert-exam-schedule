import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { acquisitionOf, parseAcquisition } from "./acquisition";

describe("취득방법 뽑기", () => {
  it("전기기사(번호 없는 모양): 시험과목 실기·검정방법·합격기준과 관련학과", () => {
    const info = acquisitionOf(readFixture("qual-info-1150.xml"));
    expect(info?.relatedMajors).toContain("전기공학");
    expect(info?.시험과목?.map((line) => line.stage)).toEqual(["필기", "실기"]);
    expect(info?.검정방법?.[0].text).toBe("객관식 4지 택일형, 과목당 20문항(과목당 30분)");
    expect(info?.합격기준?.[0].text).toBe("100점을 만점으로 하여 과목당 40점 이상, 전과목 평균 60점이상");
  });

  it("한식조리기능사(번호 붙은 모양): 뒤의 작업형 안전 안내는 자름", () => {
    const info = acquisitionOf(readFixture("qual-info-7910.xml"));
    expect(info?.시험과목).toEqual([
      { stage: "필기", text: "한식 재료관리, 음식조리 및 위생관리" },
      { stage: "실기", text: "조리작업" },
    ]);
    expect(info?.검정방법?.[1].text).toBe("작업형(70분 정도)");
  });

  it("용접기술사(①번호, 이어 쓴 줄, 면접·필기·면접 표기)", () => {
    const info = acquisitionOf(readFixture("qual-info-0011.xml"));
    expect(info?.시험과목?.[0].text).toMatch(/^용접법, .*기계공작법 및 생산관리 에 관한 사항$/);
    expect(info?.검정방법?.map((line) => line.stage)).toEqual(["필기", "면접"]);
    expect(info?.합격기준?.[0].stage).toBe("필기·면접");
  });

  it("용접기사(콜론 빠진 필기 줄)도 필기·실기 둘 다", () => {
    const info = acquisitionOf(readFixture("qual-info-1022.xml"));
    expect(info?.시험과목?.map((line) => line.stage)).toEqual(["필기", "실기"]);
    expect(info?.시험과목?.[0].text).toMatch(/^1\. 기계제작법/);
  });

  it("품질관리기술사(한 줄에 몰아 쓴 글)도 항목·단계별로", () => {
    const info = acquisitionOf(readFixture("qual-info-0770.xml"));
    expect(info?.시험과목?.[0].text).toMatch(/^품질계획 및 설계, .*관한 사항\.$/);
    expect(info?.검정방법?.map((line) => line.stage)).toEqual(["필기", "면접"]);
    expect(info?.합격기준?.[0]).toEqual({ stage: "필기·실기", text: "100점을 만점으로 하여 60점 이상." });
  });

  it("유기농업기사: 뒤에 붙은 과목 변경 알림은 합격기준에 붙이지 않고 알림 있음으로만", () => {
    const info = acquisitionOf(readFixture("qual-info-1592.xml"));
    expect(info?.합격기준?.[1]).toEqual({ stage: "실기", text: "100점을 만점으로 하여 60점이상" });
    expect(info?.hasChangeNotice).toBe(true);
    expect(acquisitionOf(readFixture("qual-info-1150.xml"))?.hasChangeNotice).toBeUndefined();
  });

  it("제목 없이 붙은 작업형 안전 안내도 자름", () => {
    const info = parseAcquisition("시험과목\n- 실기 : 가\n검정방법\n- 실기 : 작업형\n합격기준\n- 실기 : 60점 이상\n안전등급(Safety Level) : 1등급\n▼");
    expect(info?.합격기준).toEqual([{ stage: "실기", text: "60점 이상" }]);
  });

  it("구분 없는 줄·제목 줄에 붙은 값은 구분 없이 한 줄", () => {
    const info = parseAcquisition("시험과목 :수치지형도 제작(필기시험 없음)\n검정방법 :작업형(3시간 정도, 100점)\n합격기준\n- 100점을 만점으로 하여 60점 이상");
    expect(info?.시험과목).toEqual([{ stage: "", text: "수치지형도 제작(필기시험 없음)" }]);
    expect(info?.합격기준).toEqual([{ stage: "", text: "100점을 만점으로 하여 60점 이상" }]);
  });

  it("세 항목 중 하나라도 못 뽑으면 null (일부만 보여 주지 않음)", () => {
    expect(parseAcquisition("시험과목\n- 필기 : 가\n- 실기 : 나")).toBeNull();
  });

  it("모양이 다르면 null (추측하지 않음)", () => {
    expect(parseAcquisition("구 분\n교시\n시험과목\n문항수")).toBeNull();
  });
});
