import { authApi } from "@/api/method";
import type { DriverProfileResponse } from "@/types/driver";

import { DriverApiError, runDriverRequest } from "../../errors";
import { PROFILE_PATH } from "./_shared";

export type BackendDriverProfileResponse = {
  driverId: string;
  driverProfileId: string;
  companyId: string;
  companyName: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  employeeCode: string | null;
  licenseNumber: string | null;
  licenseClass: string | null;
  licenseExpiresOn: string | null;
  status: string;
};

export function mapBackendDriverProfile(
  raw: BackendDriverProfileResponse
): DriverProfileResponse {
  return {
    id: raw.driverProfileId ?? raw.driverId,
    companyId: raw.companyId,
    companyName: raw.companyName ?? "",
    userId: raw.driverId,
    fullName: raw.fullName,
    phone: raw.phone ?? "",
    email: raw.email ?? "",
    employeeCode: raw.employeeCode ?? "",
    licenseNumber: raw.licenseNumber ?? "",
    licenseClass: raw.licenseClass ?? "",
    licenseExpiresOn: raw.licenseExpiresOn ?? "",
    status: raw.status,
  };
}

export function getProfileAPI(): Promise<DriverProfileResponse> {
  return runDriverRequest(async () => {
    const raw = await authApi.get<BackendDriverProfileResponse>(PROFILE_PATH);

    if (!raw || typeof raw !== "object") {
      throw new DriverApiError("Không tìm thấy hồ sơ tài xế.", 400);
    }

    return mapBackendDriverProfile(raw);
  });
}
