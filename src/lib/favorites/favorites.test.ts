import { describe, expect, it } from "vitest";
import { MAX_FAVORITES, hasFavorite, parseFavorites, toggleFavorite, type FavoriteItem } from "./favorites";

const ELECTRIC: FavoriteItem = { slug: "전기기사", name: "전기기사" };
const INFO: FavoriteItem = { slug: "정보처리기사", name: "정보처리기사" };

describe("parseFavorites", () => {
  it("저장된 목록을 읽는다", () => {
    expect(parseFavorites(JSON.stringify([ELECTRIC, INFO]))).toEqual([ELECTRIC, INFO]);
  });

  it("비었거나 손상된 값은 빈 목록", () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites("{oops")).toEqual([]);
    expect(parseFavorites('{"slug":"x"}')).toEqual([]);
  });

  it("형식이 틀린 항목과 중복은 버린다", () => {
    expect(parseFavorites(JSON.stringify([ELECTRIC, { slug: "" }, 3, ELECTRIC, INFO]))).toEqual([ELECTRIC, INFO]);
  });

  it(`최대 ${MAX_FAVORITES}개까지만`, () => {
    const many = Array.from({ length: MAX_FAVORITES + 5 }, (_, i) => ({ slug: `s${i}`, name: `n${i}` }));
    expect(parseFavorites(JSON.stringify(many))).toHaveLength(MAX_FAVORITES);
  });
});

describe("toggleFavorite", () => {
  it("없으면 맨 앞에 추가, 있으면 뺀다", () => {
    const added = toggleFavorite([INFO], ELECTRIC);
    expect(added).toEqual([ELECTRIC, INFO]);
    expect(hasFavorite(added, "전기기사")).toBe(true);
    expect(toggleFavorite(added, ELECTRIC)).toEqual([INFO]);
  });

  it("상한을 넘으면 가장 오래된 것이 밀려난다", () => {
    const full = Array.from({ length: MAX_FAVORITES }, (_, i) => ({ slug: `s${i}`, name: `n${i}` }));
    const next = toggleFavorite(full, ELECTRIC);
    expect(next).toHaveLength(MAX_FAVORITES);
    expect(next[0]).toEqual(ELECTRIC);
    expect(hasFavorite(next, `s${MAX_FAVORITES - 1}`)).toBe(false);
  });
});
