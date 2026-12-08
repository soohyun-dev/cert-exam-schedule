import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { fetchScheduleItems, resolveApiKey } from "./api";
import { ApiError } from "./normalize";

const fixture = (name: string) => readFileSync(path.join(__dirname, "../../../fixtures", name), "utf8");

describe("resolveApiKey", () => {
  it("Encoding 키를 원본 키로 되돌린다", () => {
    expect(resolveApiKey("ab%2Fcd%2Bef%3D%3D")).toBe("ab/cd+ef==");
  });
  it("Decoding 키는 그대로 둔다", () => {
    expect(resolveApiKey("ab/cd+ef==")).toBe("ab/cd+ef==");
  });
  it("키가 없으면 ApiError", () => {
    expect(() => resolveApiKey("")).toThrow(ApiError);
  });
});

describe("fetchScheduleItems", () => {
  it("totalCount까지 페이지를 이어 받고, 키는 한 번만 인코딩된다", async () => {
    const pages = [fixture("schd-2026-T-p1.json"), fixture("schd-2026-T-p2.json")];
    const urls: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      urls.push(url);
      return new Response(pages[urls.length - 1]);
    });
    const items = await fetchScheduleItems({ year: 2026 }, { apiKey: "ab%2Fcd%3D%3D", fetch: fetchMock });
    expect(items).toHaveLength(74);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(urls[0]).toContain("serviceKey=ab%2Fcd%3D%3D");
    expect(urls[0]).toContain("numOfRows=50");
    expect(urls[1]).toContain("pageNo=2");
  });

  it("HTTP 오류는 ApiError", async () => {
    const fetchMock = vi.fn(async () => new Response("err", { status: 500 }));
    await expect(fetchScheduleItems({ year: 2026 }, { apiKey: "k", fetch: fetchMock })).rejects.toThrow(ApiError);
  });
});
