import { describe, expect, it } from "vitest";
import { PARTNER_AD, activePartnerAd } from "./partnerAd";

describe("activePartnerAd", () => {
  it("마지막 날(서울 기준)까지 보인다", () => {
    expect(activePartnerAd(new Date("2027-03-30T14:59:00Z"))).toBe(PARTNER_AD);
  });

  it("다음 날부터는 빠진다", () => {
    expect(activePartnerAd(new Date("2027-03-30T15:00:00Z"))).toBeUndefined();
  });
});
