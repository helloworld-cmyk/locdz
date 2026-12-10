import { authApi } from "@/api/method";
import { needsTripDetail, normalizeDriverTrip } from "@/lib/driver/trips";
import type { ScheduleTrip } from "@/types/driver";

import { runDriverRequest } from "../../errors";
import {
  mapBackendDriverTrip,
  TRIPS_PATH,
  tripPath,
  type BackendDriverTripResponse,
} from "./_shared";

export function listTripsAPI(): Promise<ScheduleTrip[]> {
  return runDriverRequest(async () => {
    const rawItems = await authApi.get<BackendDriverTripResponse[]>(TRIPS_PATH);
    const items = (rawItems ?? []).map(mapBackendDriverTrip);

    return Promise.all(
      items.map(async (item) => {
        if (!needsTripDetail(item) || !item.trip?.id) {
          return normalizeDriverTrip(item);
        }

        try {
          const rawDetail = await authApi.get<BackendDriverTripResponse>(
            tripPath(item.trip.id)
          );
          return normalizeDriverTrip(item, mapBackendDriverTrip(rawDetail));
        } catch {
          return normalizeDriverTrip(item);
        }
      })
    );
  });
}
