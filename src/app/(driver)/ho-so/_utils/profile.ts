import type { DriverProfile } from "@/types";
import type { DriverProfileResponse } from "@/types/driver";

/* Chuyển hồ sơ tài xế từ API thành view-model hiển thị ở màn Hồ sơ. */
export function normalizeProfile(data: DriverProfileResponse): DriverProfile {
  const initial = data.fullName?.charAt(0).toUpperCase();
  return {
    name: data.fullName,
    initial,
    meta: "Tài xế",
    fields: [
      { label: "Họ tên", value: data.fullName },
      { label: "Số điện thoại", value: data.phone },
      { label: "Email", value: data.email },
      { label: "Công ty", value: data.companyName },
    ],
    licenseNote: "Chỉ đọc — admin cập nhật",
    licenseFields: [
      { label: "Số GPLX", value: data.licenseNumber },
      {
        label: "Hạng",
        value: data.licenseClass,
        badge: "sky",
      },
      { label: "Ngày hết hạn", value: data.licenseExpiresOn },
      {
        label: "Trạng thái",
        value: data.status === "ACTIVE" ? "Còn hiệu lực" : "Hết hiệu lực",
        badge: data.status === "ACTIVE" ? "green" : undefined,
      },
    ],
  };
}
