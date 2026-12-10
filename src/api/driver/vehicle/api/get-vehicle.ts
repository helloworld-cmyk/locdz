import type { DriverVehicleResponse } from "@/types/driver";

import { DriverApiError, runDriverRequest } from "../../errors";
import { getDriverVehicleOverviewAPI } from "./_shared";

export function getVehicleAPI(): Promise<DriverVehicleResponse> {
  return runDriverRequest(async () => {
    const overview = await getDriverVehicleOverviewAPI();

    if (!overview.vehicle || typeof overview.vehicle !== "object") {
      throw new DriverApiError("Không tìm thấy thông tin xe.", 400);
    }

    return overview.vehicle;
  });
}
