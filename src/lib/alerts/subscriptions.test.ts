import { describe, expect, it } from "vitest";
import { parseAlertSubscriptions, removeSubscription, upsertSubscription } from "./subscriptions";

describe("앱 알림 구독", () => {
  it("같은 종목은 회차만 바꿔 맨 앞으로", () => {
    const list = upsertSubscription([{ slug: "a", name: "A", roundKey: "2026-1" }, { slug: "b", name: "B", roundKey: null }], { slug: "b", name: "B", roundKey: "2027-1" });
    expect(list).toEqual([{ slug: "b", name: "B", roundKey: "2027-1" }, { slug: "a", name: "A", roundKey: "2026-1" }]);
    expect(removeSubscription(list, "a")).toEqual([{ slug: "b", name: "B", roundKey: "2027-1" }]);
  });

  it("손상된 저장값은 버린다", () => {
    expect(parseAlertSubscriptions("{oops")).toEqual([]);
    expect(parseAlertSubscriptions(JSON.stringify([{ slug: "a", name: "A", roundKey: 1 }, { slug: "b", name: "B", roundKey: null }]))).toEqual([{ slug: "b", name: "B", roundKey: null }]);
  });
});
