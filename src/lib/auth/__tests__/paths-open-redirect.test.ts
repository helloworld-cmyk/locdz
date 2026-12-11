import { describe, expect, it } from "vitest";

import { LOGIN_PATH, safeRedirectPath } from "../paths";

describe("safeRedirectPath — biên open-redirect (adversarial)", () => {
  it("giữ đường dẫn nội bộ hợp lệ (kể cả query/hash)", () => {
    expect(safeRedirectPath("/chuyen?a=1")).toBe("/chuyen?a=1");
    expect(safeRedirectPath("/lich-chay#top")).toBe("/lich-chay#top");
    expect(safeRedirectPath("/")).toBe("/");
  });

  it("trả fallback cho input rỗng/chỉ khoảng trắng", () => {
    expect(safeRedirectPath("")).toBeNull();
    expect(safeRedirectPath("   ")).toBeNull();
    expect(safeRedirectPath("\t\n")).toBeNull();
    expect(safeRedirectPath(null, "/home")).toBe("/home");
  });

  it("chặn URL tuyệt đối và scheme lạ", () => {
    expect(safeRedirectPath("http://evil.com")).toBeNull();
    expect(safeRedirectPath("https://evil.com/x")).toBeNull();
    expect(safeRedirectPath("javascript:alert(1)")).toBeNull();
    expect(safeRedirectPath("data:text/html,x")).toBeNull();
  });

  it("chặn protocol-relative và backslash", () => {
    expect(safeRedirectPath("//evil.com")).toBeNull();
    expect(safeRedirectPath("///evil.com")).toBeNull();
    expect(safeRedirectPath("/\\evil.com")).toBeNull();
    expect(safeRedirectPath("\\/evil.com")).toBeNull();
  });

  it("chặn quay về chính trang đăng nhập (kể cả query)", () => {
    expect(safeRedirectPath(LOGIN_PATH)).toBeNull();
    expect(safeRedirectPath(`${LOGIN_PATH}?next=/`)).toBeNull();
    expect(safeRedirectPath(`  ${LOGIN_PATH}?x=1  `)).toBeNull();
    expect(safeRedirectPath("/dang-nhap/")).toBe("/dang-nhap/");
  });

  it.fails(
    "BUG-DRV-04: ký tự điều khiển nhúng (LF/TAB/CR) lọt qua, browser chuẩn hoá thành protocol-relative",
    () => {
      // `new URL("/\n/evil.com", base)` → https://evil.com/ (browser bỏ LF/TAB/CR).
      expect(safeRedirectPath("/\n/evil.com")).toBeNull();
      expect(safeRedirectPath("/\t/evil.com")).toBeNull();
      expect(safeRedirectPath("/\r/evil.com")).toBeNull();
    },
  );
});
