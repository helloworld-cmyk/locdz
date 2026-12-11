import type { DriverProfileResponse } from "@/types/driver";

export function makeProfile(
  overrides: Partial<DriverProfileResponse> = {}
): DriverProfileResponse {
  return {
    id: "profile-1",
    companyId: "company-1",
    companyName: "Nhà xe Phương Nam",
    userId: "user-1",
    fullName: "Nguyễn Văn Tài",
    phone: "0912345678",
    email: "tai@x.com",
    employeeCode: "TX-01",
    licenseNumber: "012345678901",
    licenseClass: "D1",
    licenseExpiresOn: "2027-06-30",
    status: "ACTIVE",
    ...overrides,
  };
}