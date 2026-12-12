import { expect, test } from "@playwright/test";

test("/favicon.ico: 로고 아이콘 파일이 아이콘 형식으로 옴 (검색엔진 사이트 아이콘)", async ({ request }) => {
  const response = await request.get("/favicon.ico");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/icon/);
  const body = await response.body();
  expect([body.readUInt16LE(0), body.readUInt16LE(2), body.readUInt16LE(4)]).toEqual([0, 1, 3]);
});
