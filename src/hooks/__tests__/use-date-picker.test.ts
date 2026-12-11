import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  formatDisplay,
  MONTH_NAMES,
  MONTH_SHORT,
  pad,
  useDatePicker,
} from "../use-date-picker";

describe("pad / formatDisplay / hằng số tháng", () => {
  it("pad zero-pad về 2 chữ số, giữ số dài", () => {
    expect(pad(0)).toBe("00");
    expect(pad(7)).toBe("07");
    expect(pad(12)).toBe("12");
    expect(pad(100)).toBe("100");
  });

  it("MONTH_NAMES đủ 12 tháng và short name", () => {
    expect(MONTH_NAMES).toHaveLength(12);
    expect(MONTH_SHORT[0]).toBe("Th1");
    expect(MONTH_SHORT[11]).toBe("Th12");
  });

  it("formatDisplay theo mức chi tiết của giá trị", () => {
    expect(formatDisplay(null)).toBe("");
    expect(formatDisplay({ year: 2026, month: null, day: null })).toBe("2026");
    expect(formatDisplay({ year: 2026, month: 5, day: null })).toBe("06/2026");
    expect(formatDisplay({ year: 2026, month: 5, day: 7 })).toBe("07/06/2026");
  });
});

describe("useDatePicker — parse & trạng thái", () => {
  it("parse giá trị hợp lệ ở các mức năm/tháng/ngày", () => {
    const { result } = renderHook(() =>
      useDatePicker({ value: "2026-02-15", onChange: vi.fn() }),
    );
    expect(result.current.parsed).toEqual({ year: 2026, month: 1, day: 15 });
    expect(result.current.days).toHaveLength(42);
    expect(result.current.days.filter((d) => d.inMonth)).toHaveLength(28);
    expect(result.current.title).toBe("Tháng 2, 2026");
  });

  it("parse năm/tháng rời", () => {
    const year = renderHook(() =>
      useDatePicker({ value: "2026", onChange: vi.fn() }),
    );
    expect(year.result.current.parsed).toEqual({ year: 2026, month: null, day: null });

    const month = renderHook(() =>
      useDatePicker({ value: "2026-02", onChange: vi.fn() }),
    );
    expect(month.result.current.parsed).toEqual({ year: 2026, month: 1, day: null });
  });

  it("giá trị không hợp lệ → parsed null (ngày tràn, tháng > 12)", () => {
    for (const value of ["abc", "", "2026-02-30", "2026-13-01", "2026-00-10"]) {
      const { result } = renderHook(() =>
        useDatePicker({ value, onChange: vi.fn() }),
      );
      expect(result.current.parsed).toBeNull();
    }
  });

  it("isDisabled theo min/max", () => {
    const { result } = renderHook(() =>
      useDatePicker({
        value: "2026-02-15",
        onChange: vi.fn(),
        min: "2026-02-10",
        max: "2026-02-20",
      }),
    );
    expect(result.current.isDisabled("2026-02-01")).toBe(true);
    expect(result.current.isDisabled("2026-02-10")).toBe(false);
    expect(result.current.isDisabled("2026-02-20")).toBe(false);
    expect(result.current.isDisabled("2026-02-25")).toBe(true);
  });

  it("choose gọi onChange và đóng; choose ngày bị chặn thì bỏ qua", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useDatePicker({ value: "", onChange, min: "2026-02-10" }),
    );

    act(() => result.current.choose("2026-02-15"));
    expect(onChange).toHaveBeenCalledWith("2026-02-15");

    onChange.mockClear();
    act(() => result.current.choose("2026-02-01"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clearValue xoá giá trị về chuỗi rỗng", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useDatePicker({ value: "2026-02-15", onChange }),
    );
    act(() => result.current.clearValue());
    expect(onChange).toHaveBeenCalledWith("");
  });
});
