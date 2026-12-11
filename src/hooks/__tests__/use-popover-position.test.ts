import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { usePopoverPosition } from "../use-popover-position";

type Rect = { left: number; top: number; bottom: number; width: number };

function anchor(rect: Rect) {
  const element = {
    getBoundingClientRect: () => ({
      ...rect,
      right: rect.left + rect.width,
      height: rect.bottom - rect.top,
      x: rect.left,
      y: rect.top,
      toJSON: () => ({}),
    }),
  } as unknown as HTMLElement;
  return { current: element };
}

describe("usePopoverPosition", () => {
  afterEach(() => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 768 });
  });

  it("open=false luôn trả null", () => {
    const ref = anchor({ left: 0, top: 0, bottom: 40, width: 200 });
    const { result } = renderHook(() => usePopoverPosition(false, ref));
    expect(result.current).toBeNull();
  });

  it("đủ chỗ bên dưới → neo theo top và tôn trọng minWidth", () => {
    const ref = anchor({ left: 100, top: 100, bottom: 140, width: 200 });
    const { result } = renderHook(() => usePopoverPosition(true, ref, 300, 440));
    expect(result.current).toEqual({ left: 100, width: 300, top: 146, maxHeight: 440 });
  });

  it("thiếu chỗ bên dưới → lật lên trên, neo theo bottom", () => {
    const ref = anchor({ left: 100, top: 600, bottom: 700, width: 200 });
    const { result } = renderHook(() => usePopoverPosition(true, ref));
    expect(result.current).toMatchObject({ left: 100, width: 200, bottom: 174 });
    expect(result.current?.top).toBeUndefined();
  });

  it("kẹp left vào lề trái khi anchor tràn ra ngoài", () => {
    const ref = anchor({ left: -50, top: 100, bottom: 140, width: 200 });
    const { result } = renderHook(() => usePopoverPosition(true, ref));
    expect(result.current?.left).toBe(12);
  });

  it("kẹp width theo bề rộng cửa sổ nhỏ và không vượt lề", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 300 });
    const ref = anchor({ left: 10, top: 100, bottom: 140, width: 500 });
    const { result } = renderHook(() => usePopoverPosition(true, ref, 300));
    expect(result.current?.width).toBe(276); // 300 - 12*2
    expect(result.current?.left).toBe(12);
  });

  it("anchor null (ref chưa gắn) → giữ null, không crash", () => {
    const ref = { current: null };
    const { result } = renderHook(() => usePopoverPosition(true, ref));
    expect(result.current).toBeNull();
  });
});
