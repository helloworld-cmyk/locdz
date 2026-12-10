import { authApi } from "@/api/method";
import { wrapRequest } from "@/api/types";
import type {
  DriverProfileResponse,
  UpdateDriverProfileRequest,
} from "@/types/driver";

import { DriverApiError, runDriverRequest } from "../../errors";
import {
  mapBackendDriverProfile,
  type BackendDriverProfileResponse,
} from "./get-profile";
import { PROFILE_PATH } from "./_shared";

export function updateProfileAPI(
  data: UpdateDriverProfileRequest
): Promise<DriverProfileResponse> {
  return runDriverRequest(async () => {
    const raw = await authApi.patch<BackendDriverProfileResponse>(
      PROFILE_PATH,
      wrapRequest(data)
    );

    if (!raw || typeof raw !== "object") {
      throw new DriverApiError("Không cập nhật được hồ sơ.", 400);
    }

    return mapBackendDriverProfile(raw);
  });
}
