import { describe, expect, it } from "vitest";

import { makeProfile } from "@/test/fixtures/profile";
import { normalizeProfile } from "../profile";

describe("normalizeProfile — hồ sơ tài xế", () => {
  it("map tên viết tắt và thông tin cơ bản", () => {
    const profile = normalizeProfile(makeProfile());

    expect(profile.name).toBe("Nguyễn Văn Tài");
    expect(profile.initial).toBe("N");
    expect(profile.meta).toBe("Tài xế");
    expect(profile.fields).toEqual([
      { label: "Họ tên", value: "Nguyễn Văn Tài" },
      { label: "Số điện thoại", value: "0912345678" },
      { label: "Email", value: "tai@x.com" },
      { label: "Công ty", value: "Nhà xe Phương Nam" },
    ]);
  });

  it("GPLX ACTIVE hiển thị còn hiệu lực kèm badge xanh", () => {
    const profile = normalizeProfile(makeProfile());
    expect(profile.licenseFields).toContainEqual({
      label: "Hạng",
      value: "D1",
      badge: "sky",
    });
    expect(profile.licenseFields).toContainEqual({
      label: "Trạng thái",
      value: "Còn hiệu lực",
      badge: "green",
    });
  });

  it("trạng thái không ACTIVE hiển thị hết hiệu lực, không badge", () => {
    const profile = normalizeProfile(makeProfile({ status: "SUSPENDED" }));
    expect(profile.licenseFields).toContainEqual({
      label: "Trạng thái",
      value: "Hết hiệu lực",
      badge: undefined,
    });
  });

  it("tên rỗng không vỡ (initial rỗng)", () => {
    expect(normalizeProfile(makeProfile({ fullName: "" })).initial).toBe("");
  });
});