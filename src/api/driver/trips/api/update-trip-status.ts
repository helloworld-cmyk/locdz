import { authApi } from "@/api/method";
import { wrapRequest } from "@/api/types";
import type { DriverTripStatusResponse } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import {
  mapBackendDriverTrip,
  tripPath,
  type BackendDriverTripResponse,
} from "./_shared";

export function updateTripStatusAPI(
  tripId: string,
  status: "IN_PROGRESS" | "COMPLETED",
  actualAt?: string
): Promise<DriverTripStatusResponse> {
  return runDriverRequest(async () => {
    const raw = await authApi.patch<BackendDriverTripResponse>(
      tripPath(tripId, "status"),
      wrapRequest({
        status,
        ...(actualAt ? { actualAt } : {}),
      })
    );
    return mapBackendDriverTrip(raw);
  });
}
