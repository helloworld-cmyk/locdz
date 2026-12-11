import { describe, expect, it } from "vitest";

import type { DriverProfileResponse } from "@/types/driver";
import { makeProfile } from "@/test/fixtures/profile";
import { normalizeProfile } from "../profile";

describe("normalizeProfile — biên dữ liệu hồ sơ", () => {
  it("viết tắt lấy chữ đầu và viết hoa", () => {
    expect(normalizeProfile(makeProfile({ fullName: "nguyễn văn tài" })).initial).toBe(
      "N",
    );
  });

  it("fullName undefined không crash (cast dữ liệu xấu)", () => {
    const bad = { ...makeProfile(), fullName: undefined } as unknown as DriverProfileResponse;
    const profile = normalizeProfile(bad);
    expect(profile.name).toBeUndefined();
    expect(profile.initial).toBeUndefined();
  });

  it("luôn có 4 field cơ bản theo thứ tự", () => {
    const profile = normalizeProfile(makeProfile({ phone: "", email: "" }));
    expect(profile.fields.map((f) => f.label)).toEqual([
      "Họ tên",
      "Số điện thoại",
      "Email",
      "Công ty",
    ]);
    expect(profile.licenseNote).toBe("Chỉ đọc — admin cập nhật");
  });

  it("chỉ status ACTIVE mới có badge xanh và nhãn còn hiệu lực", () => {
    const active = normalizeProfile(makeProfile({ status: "ACTIVE" }));
    expect(active.licenseFields).toContainEqual({
      label: "Trạng thái",
      value: "Còn hiệu lực",
      badge: "green",
    });

    for (const status of ["SUSPENDED", "PENDING", "CLOSED", "", undefined]) {
      const profile = normalizeProfile(
        makeProfile({ status: status as string }),
      );
      expect(profile.licenseFields).toContainEqual({
        label: "Trạng thái",
        value: "Hết hiệu lực",
        badge: undefined,
      });
    }
  });

  it("hạng GPLX luôn có badge sky kể cả rỗng", () => {
    const profile = normalizeProfile(makeProfile({ licenseClass: "" }));
    expect(profile.licenseFields).toContainEqual({
      label: "Hạng",
      value: "",
      badge: "sky",
    });
  });
});
