import { describe, expect, it } from "vitest";

import { statusColor } from "../status";

describe("statusColor — màu thông báo đăng nhập", () => {
  it("ánh xạ error/success/info", () => {
    expect(statusColor("error")).toBe("text-red-600");
    expect(statusColor("success")).toBe("text-green-600");
    expect(statusColor("info")).toBe("text-sky-600");
  });

  it("giá trị lạ rơi về mặc định sky", () => {
    expect(statusColor("other" as never)).toBe("text-sky-600");
  });
});
