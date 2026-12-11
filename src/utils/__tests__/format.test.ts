import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  formatCurrency,
  formatDistance,
  formatDuration,
  formatInspection,
  formatLocalTime,
  formatMoney,
  formatTime,
  formatWhen,
  maskPhone,
} from "../format";

describe("maskPhone — che SĐT hành khách (PII)", () => {
  it("che dạng head *** tail cho SĐT đủ dài", () => {
    expect(maskPhone("0912345678")).toBe("0912 *** 678");
    expect(maskPhone("+84 912 345 678")).toBe("8491 *** 678");
    expect(maskPhone("1234567")).toBe("1234 *** 567");
  });

  it("bỏ hết ký tự không phải số trước khi che", () => {
    expect(maskPhone("0912.345.678")).toBe("0912 *** 678");
  });

  it(
    "BUG-DRV-01: SĐT ngắn (< 7 chữ số) đang bị trả nguyên bản, rò rỉ PII",
    () => {
      // Không được trả lại chuỗi gốc chưa che với bất kỳ độ dài nào.
      expect(maskPhone("123456")).not.toBe("123456");
      expect(maskPhone("abc")).not.toBe("abc");
    },
  );
});

describe("formatMoney / formatCurrency", () => {
  it("formatMoney định dạng VND", () => {
    expect(formatMoney(0)).toContain("0");
    expect(formatMoney(250000)).toContain("250.000");
    expect(formatMoney(-5000)).toContain("5.000");
  });

  it("formatCurrency trả — với null/NaN/Infinity", () => {
    expect(formatCurrency(null)).toBe("—");
    expect(formatCurrency(undefined)).toBe("—");
    expect(formatCurrency(Number.NaN)).toBe("—");
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatCurrency(0)).toContain("0");
  });
});

describe("formatTime / formatLocalTime (TZ Asia/Ho_Chi_Minh)", () => {
  it("formatTime theo múi giờ cố định", () => {
    expect(formatTime("2026-01-15T08:00:00+07:00")).toBe("08:00");
    expect(formatTime("2026-01-15T00:30:00Z")).toBe("07:30");
  });

  it("formatTime/formatLocalTime trả --:-- với thiếu/sai dữ liệu", () => {
    expect(formatTime(undefined)).toBe("--:--");
    expect(formatTime("abc")).toBe("--:--");
    expect(formatLocalTime(undefined)).toBe("--:--");
    expect(formatLocalTime("abc")).toBe("--:--");
  });

  it("formatLocalTime dùng cùng múi giờ cố định HCM như formatTime", () => {
    expect(formatLocalTime("2026-01-15T08:00:00+07:00")).toBe("08:00");
    expect(formatLocalTime("2026-01-15T00:30:00Z")).toBe("07:30");
  });
});

describe("formatWhen — nhãn ngày giờ", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T23:30:00+07:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("hôm nay dùng nhãn Hôm nay", () => {
    expect(formatWhen("2026-01-15T08:00:00+07:00")).toBe("Hôm nay · 08:00");
  });

  it("ngày khác hiển thị dd/mm", () => {
    expect(formatWhen("2026-01-14T23:00:00+07:00")).toBe("14-01 · 23:00");
  });

  it("thiếu/sai dữ liệu trả —", () => {
    expect(formatWhen(undefined)).toBe("—");
    expect(formatWhen("abc")).toBe("—");
  });
});

describe("formatDuration / formatDistance / formatInspection", () => {
  it("formatDuration xử lý biên 0/âm/null/giá trị thường", () => {
    expect(formatDuration(0)).toBe("—");
    expect(formatDuration(-5)).toBe("—");
    expect(formatDuration(null)).toBe("—");
    expect(formatDuration(Number.NaN)).toBe("—");
    expect(formatDuration(45)).toBe("45 phút");
    expect(formatDuration(60)).toBe("1 giờ");
    expect(formatDuration(90)).toBe("1 giờ 30 phút");
    expect(formatDuration(120)).toBe("2 giờ");
  });

  it("formatDistance bỏ giá trị âm/không hợp lệ", () => {
    expect(formatDistance(null)).toBe("—");
    expect(formatDistance(-1)).toBe("—");
    expect(formatDistance(Number.NaN)).toBe("—");
    expect(formatDistance(0)).toBe("0 km");
    expect(formatDistance(320)).toBe("320 km");
    expect(formatDistance(1.25)).toBe("1,3 km");
  });

  it("formatInspection trả chuỗi rỗng khi thiếu/sai", () => {
    expect(formatInspection(null)).toBe("");
    expect(formatInspection("abc")).toBe("");
    expect(formatInspection("2026-06-30")).toBe("Đăng kiểm 06/2026");
  });
});