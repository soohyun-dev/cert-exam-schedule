import { describe, expect, it } from "vitest";
import { readFixture } from "@/test/fixtures";
import { addressKeyOf, cleanSites, formatTel, parseSiteXml, regionOf, siteNameOf } from "./sites";

describe("시험장 정리", () => {
  const sites = cleanSites(parseSiteXml(readFixture("exam-area-01.xml")));

  it("상설·디지털만, 사용안함·연기시험자·편의제공 행은 빼고 같은 주소 시험실은 한 곳으로", () => {
    expect(sites.map((s) => [s.name, s.kind]).sort()).toEqual([
      ["대왕중학교", "상설시험장"],
      ["서울강남디지털국가자격시험센터", "디지털시험센터"],
      ["서울국가자격시험장", "상설시험장"],
    ]);
  });

  it("주소 첫 단어로 시·도, 원본 이름의 주차 안내를 따로", () => {
    const seoul = sites.find((s) => s.name === "서울국가자격시험장");
    expect(seoul?.region).toBe("서울");
    expect(sites.find((s) => s.name === "대왕중학교")?.parking).toBe("주차절대불가");
  });
});

describe("규칙", () => {
  it("시·도 이름 섞임", () => {
    expect(regionOf("서울시 마포구")).toBe("서울");
    expect(regionOf("전남광주통합특별시 북구")).toBe("광주·전남");
    expect(regionOf("(계명대학교 뒤")).toBeNull();
  });
  it("장소 이름", () => {
    expect(siteNameOf("서울국가자격시험장 3층(휘경동)_주차협소")).toBe("서울국가자격시험장");
    expect(siteNameOf("성암국제무역고등학교 1실(컴퓨터그래픽)")).toBe("성암국제무역고등학교");
    expect(siteNameOf("서울남부디지털시험센터(영등포구)★주차불가★")).toBe("서울남부디지털시험센터(영등포구)");
    expect(siteNameOf("수원디지털시험센터(")).toBe("수원디지털시험센터");
  });
  it("같은 장소: 건물·층 설명이 달라도 도로명 번호까지 같으면 하나", () => {
    expect(addressKeyOf("서울", "서울특별시 강남구 테헤란로 418(대치동) 다봉타워 7층")).toBe(addressKeyOf("서울", "서울 강남구 테헤란로 418 다봉빌딩(타워) 7층"));
  });
  it("같은 주소에선 장소 이름다운 것을 고름", () => {
    const sites = cleanSites([
      { name: "삼각대", kind: "국가자격시험장(구공단상설)", address: "서울특별시 동대문구 장안벚꽃로 279 (휘경동)", guide: "", tel: "" },
      { name: "서울국가자격시험장 2층(휘경동)", kind: "국가자격시험장(구공단상설)", address: "서울특별시 동대문구 장안벚꽃로 279 (휘경동)", guide: "", tel: "" },
      { name: "미사용", kind: "국가자격시험장(구공단상설)", address: "서울특별시 중구 세종대로 1", guide: "", tel: "" },
    ]);
    expect(sites.map((site) => site.name)).toEqual(["서울국가자격시험장"]);
  });
  it("전화번호", () => {
    expect(formatTel("0335706114")).toBe("033-570-6114");
    expect(formatTel("0221234567")).toBe("02-2123-4567");
  });
});
