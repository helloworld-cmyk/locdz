import type { DriverVehicleRecentTrip } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import { getDriverVehicleOverviewAPI } from "./_shared";

export function listVehicleRecentTripsAPI(): Promise<
  DriverVehicleRecentTrip[]
> {
  return runDriverRequest(async () => {
    const overview = await getDriverVehicleOverviewAPI();
    return overview.recentTrips ?? [];
  });
}
