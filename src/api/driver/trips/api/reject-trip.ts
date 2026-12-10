import { authApi } from "@/api/method";
import { wrapRequest } from "@/api/types";
import type { DriverRejectTripResponse } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import {
  mapBackendDriverTrip,
  tripPath,
  type BackendDriverTripResponse,
} from "./_shared";

export function rejectTripAPI(
  tripId: string,
  reason: string
): Promise<DriverRejectTripResponse> {
  return runDriverRequest(async () => {
    const raw = await authApi.post<BackendDriverTripResponse>(
      tripPath(tripId, "reject"),
      wrapRequest({ reason })
    );
    return mapBackendDriverTrip(raw);
  });
}
