import { describe, expect, it } from "vitest";
import { packIco } from "./ico";

const fakePng = (length: number, fill: number) => new Uint8Array(length).fill(fill);

describe("packIco", () => {
  const ico = packIco([
    { size: 16, png: fakePng(10, 1) },
    { size: 32, png: fakePng(20, 2) },
  ]);
  const view = new DataView(ico.buffer);

  it("머리: 아이콘 종류 1, 그림 2개", () => {
    expect(view.getUint16(0, true)).toBe(0);
    expect(view.getUint16(2, true)).toBe(1);
    expect(view.getUint16(4, true)).toBe(2);
  });

  it("목록 항목이 크기·길이·위치를 가리키고 PNG가 그 자리에 그대로", () => {
    expect(view.getUint8(6)).toBe(16);
    expect(view.getUint32(6 + 8, true)).toBe(10);
    const firstOffset = view.getUint32(6 + 12, true);
    expect(firstOffset).toBe(6 + 2 * 16);
    expect(ico[firstOffset]).toBe(1);
    expect(view.getUint8(22)).toBe(32);
    expect(ico[view.getUint32(22 + 12, true)]).toBe(2);
    expect(ico.length).toBe(6 + 32 + 30);
  });

  it("256 크기는 0으로 적음", () => {
    expect(new DataView(packIco([{ size: 256, png: fakePng(1, 0) }]).buffer).getUint8(6)).toBe(0);
  });
});
