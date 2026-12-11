import { describe, expect, it } from "vitest";

import { LOGIN_PATH, safeRedirectPath } from "../paths";

describe("safeRedirectPath — chống open-redirect", () => {
  it("chỉ nhận đường dẫn nội bộ bắt đầu bằng một /", () => {
    expect(safeRedirectPath("/chuyen?x=1")).toBe("/chuyen?x=1");
    expect(safeRedirectPath("  /lich-chay  ")).toBe("/lich-chay");
  });

  it("trả fallback khi thiếu/rỗng/không phải đường dẫn nội bộ", () => {
    expect(safeRedirectPath(null, "/")).toBe("/");
    expect(safeRedirectPath(undefined, "/")).toBe("/");
    expect(safeRedirectPath("", "/")).toBe("/");
    expect(safeRedirectPath("relative", "/")).toBe("/");
    expect(safeRedirectPath("javascript:alert(1)", "/")).toBe("/");
  });

  it("chặn protocol-relative và backslash", () => {
    expect(safeRedirectPath("//evil.com", "/")).toBe("/");
    expect(safeRedirectPath("/\\evil.com", "/")).toBe("/");
  });

  it("chặn quay lại chính trang đăng nhập (tránh vòng lặp redirect)", () => {
    expect(safeRedirectPath(LOGIN_PATH, "/")).toBe("/");
    expect(safeRedirectPath(`${LOGIN_PATH}?next=%2F`, "/")).toBe("/");
    expect(safeRedirectPath("/dang-nhapX", "/")).toBe("/dang-nhapX");
  });

  it("không có fallback trả null", () => {
    expect(safeRedirectPath("//evil.com")).toBeNull();
  });
});