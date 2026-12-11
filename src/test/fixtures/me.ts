import type { MeResponse } from "@/api/auth/api/get-me";

export function makeMe(overrides: Partial<MeResponse> = {}): MeResponse {
  return {
    id: "user-1",
    fullName: "Nguyễn Văn Tài",
    phone: "0912345678",
    email: "tai@x.com",
    accountStatus: "ACTIVE",
    authorities: ["DRIVER:company-1"],
    ...overrides,
  };
}
