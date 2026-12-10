import { authApi } from "@/api/method";
import { wrapRequest } from "@/api/types";
import type { DriverTripStatusResponse } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import {
  mapBackendDriverTrip,
  tripPath,
  type BackendDriverTripResponse,
} from "./_shared";

export function updateAssignmentStatusAPI(
  tripId: string,
  status: "PREPARING" | "ARRIVED"
): Promise<DriverTripStatusResponse> {
  return runDriverRequest(async () => {
    const raw = await authApi.patch<BackendDriverTripResponse>(
      tripPath(tripId, "assignment-status"),
      wrapRequest({ status })
    );
    return mapBackendDriverTrip(raw);
  });
}
