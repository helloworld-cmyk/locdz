import { authApi } from "@/api/method";
import type { DriverTripDetail } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import {
  mapBackendDriverTrip,
  tripPath,
  type BackendDriverTripResponse,
} from "./_shared";

export function getTripAPI(tripId: string): Promise<DriverTripDetail> {
  return runDriverRequest(async () => {
    const raw = await authApi.get<BackendDriverTripResponse>(tripPath(tripId));
    return mapBackendDriverTrip(raw);
  });
}
