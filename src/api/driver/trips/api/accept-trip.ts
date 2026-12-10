import { authApi } from "@/api/method";
import type { DriverTripStatusResponse } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import {
  mapBackendDriverTrip,
  tripPath,
  type BackendDriverTripResponse,
} from "./_shared";

export function acceptTripAPI(
  tripId: string
): Promise<DriverTripStatusResponse> {
  return runDriverRequest(async () => {
    const raw = await authApi.post<BackendDriverTripResponse>(
      tripPath(tripId, "accept")
    );
    return mapBackendDriverTrip(raw);
  });
}
