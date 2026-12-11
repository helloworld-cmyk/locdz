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

describe("maskPhone — biên độ dài/ký tự (>= 7 chữ số)", () => {
  it("đúng 7 chữ số vẫn che", () => {
    expect(maskPhone("1234567")).toBe("1234 *** 567");
  });

  it("số rất dài chỉ lấy 4 đầu và 3 cuối", () => {
    expect(maskPhone("123456789012345")).toBe("1234 *** 345");
  });

  it("bỏ mọi ký tự không phải chữ số trước khi che", () => {
    expect(maskPhone("+84-912-345-678")).toBe("8491 *** 678");
    expect(maskPhone("(091) 234.5678")).toBe("0912 *** 678");
    expect(maskPhone("  0912  345  678  ")).toBe("0912 *** 678");
  });
});

describe("formatMoney / formatCurrency — biên số", () => {
  it("formatMoney giữ dấu âm và số rất lớn", () => {
    expect(formatMoney(-5000)).toContain("5.000");
    expect(formatMoney(-5000)).toContain("-");
    expect(formatMoney(Number.MAX_SAFE_INTEGER)).toContain("9.007.199.254.740.991");
  });

  it("formatMoney chặn NaN/Infinity/null/undefined → — (không in 'NaN ₫'/'∞ ₫')", () => {
    expect(formatMoney(Number.NaN)).toBe("—");
    expect(formatMoney(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatMoney(Number.NEGATIVE_INFINITY)).toBe("—");
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(undefined)).toBe("—");
  });

  it("formatCurrency chặn NaN/Infinity/null/undefined → —", () => {
    expect(formatCurrency(Number.NaN)).toBe("—");
    expect(formatCurrency(Number.NEGATIVE_INFINITY)).toBe("—");
    expect(formatCurrency(null)).toBe("—");
    expect(formatCurrency(undefined)).toBe("—");
  });

  it("formatCurrency giữ số âm", () => {
    expect(formatCurrency(-5000)).toContain("-5.000");
  });
});

describe("formatTime / formatWhen — biên ngày giờ", () => {
  it("formatTime xử lý chuỗi ngày chỉ có YYYY-MM-DD theo UTC", () => {
    // "2026-01-15" = 00:00 UTC = 07:00 giờ HCM.
    expect(formatTime("2026-01-15")).toBe("07:00");
  });

  it("formatTime rỗng/ký tự lạ → --:--", () => {
    expect(formatTime("")).toBe("--:--");
    expect(formatTime("2026-13-40T99:99")).toBe("--:--");
  });

  describe("formatWhen quanh nửa đêm (pin TZ HCM)", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-15T23:30:00+07:00"));
    });
    afterEach(() => vi.useRealTimers());

    it("ISO cùng ngày theo HCM → Hôm nay", () => {
      expect(formatWhen("2026-01-15T00:00:00+07:00")).toBe("Hôm nay · 00:00");
    });

    it("ISO UTC vừa sang ngày mới theo HCM → nhãn ngày hôm sau", () => {
      expect(formatWhen("2026-01-15T17:00:00Z")).toBe("16-01 · 00:00");
    });
  });
});

describe("đồng bộ timezone cố định HCM cho mọi hàm định dạng ngày/giờ", () => {
  it("formatLocalTime cùng múi giờ với formatTime cho mọi ISO", () => {
    const samples = [
      "2026-01-15T00:00:00+07:00",
      "2026-01-15T00:30:00Z",
      "2026-06-30T23:59:00+07:00",
      "2026-12-31T17:00:00Z",
    ];

    for (const iso of samples) {
      expect(formatLocalTime(iso)).toBe(formatTime(iso));
    }
  });

  it("formatInspection lấy tháng/năm theo HCM chứ không theo TZ máy", () => {
    // 2025-12-31T18:00:00Z = 2026-01-01 01:00 giờ HCM ⇒ tháng 01/2026.
    expect(formatInspection("2025-12-31T18:00:00Z")).toBe("Đăng kiểm 01/2026");
    // 2026-06-30T18:00:00Z = 2026-07-01 01:00 giờ HCM ⇒ tháng 07/2026.
    expect(formatInspection("2026-06-30T18:00:00Z")).toBe("Đăng kiểm 07/2026");
  });
});

describe("formatDuration / formatDistance / formatInspection — biên", () => {
  it("formatDuration chặn Infinity, làm tròn > 60", () => {
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatDuration(59.6)).toBe("1 giờ");
    expect(formatDuration(61)).toBe("1 giờ 1 phút");
    expect(formatDuration(1.2)).toBe("1 phút");
    expect(formatDuration(1440)).toBe("24 giờ");
  });

  it("formatDistance chặn Infinity và định dạng hàng nghìn", () => {
    expect(formatDistance(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatDistance(0)).toBe("0 km");
    expect(formatDistance(1234.56)).toContain("1.234,6");
  });

  it("formatInspection zero-pad tháng và bỏ dữ liệu xấu", () => {
    expect(formatInspection("2026-06-30")).toBe("Đăng kiểm 06/2026");
    expect(formatInspection("2026-11-01")).toBe("Đăng kiểm 11/2026");
    expect(formatInspection("")).toBe("");
    expect(formatInspection("không-phải-ngày")).toBe("");
  });
});
