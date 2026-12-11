import { describe, expect, it } from "vitest";
import { compareHrefOf, isBasketFull, toggleBasket } from "./basket";

const item = (slug: string) => ({ slug, name: slug });

describe("비교함", () => {
  it("없으면 뒤에 담고, 있으면 뺀다", () => {
    const basket = toggleBasket([item("a")], item("b"));
    expect(basket.map((i) => i.slug)).toEqual(["a", "b"]);
    expect(toggleBasket(basket, item("a")).map((i) => i.slug)).toEqual(["b"]);
  });

  it("3개면 꽉 차서 더 담지 않는다", () => {
    const full = [item("a"), item("b"), item("c")];
    expect(isBasketFull(full)).toBe(true);
    expect(toggleBasket(full, item("d"))).toBe(full);
  });

  it("비교 페이지 주소", () => {
    expect(compareHrefOf(["전기기사", "전기산업기사"])).toBe(`/compare?items=${encodeURIComponent("전기기사")},${encodeURIComponent("전기산업기사")}`);
    expect(compareHrefOf([])).toBe("/compare");
  });
});
