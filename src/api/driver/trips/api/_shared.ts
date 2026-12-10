import type {
  DriverAssignmentStatus,
  DriverTripDetail,
  DriverTripStatus,
} from "@/types/driver";

export const TRIPS_PATH = "/me/driver-trips";

export function tripPath(tripId: string, suffix?: string): string {
  const base = `${TRIPS_PATH}/${encodeURIComponent(tripId)}`;

  return suffix ? `${base}/${suffix}` : base;
}

export type BackendDriverTripResponse = {
  tripId: string;
  tripCode: string;
  companyId: string;
  companyName: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  originAreaName: string;
  destinationAreaName: string;
  distanceKm: number | null;
  durationMinutes: number | null;
  departureAt: string;
  expectedArrivalAt: string;
  actualDepartureAt: string | null;
  actualArrivalAt: string | null;
  baseFareAmount: number | null;
  driverWage: number | null;
  currency: string;
  tripStatus: DriverTripStatus;
  assignmentStatus: DriverAssignmentStatus;
  assignedAt: string | null;
  acceptedAt: string | null;
  vehicleId: string | null;
  vehiclePlate: string | null;
  vehicleModel: string | null;
  vehicleCapacity: number | null;
  passengerCount: number;
  expectedRevenue: number;
  collectedRevenue: number;
  passengers?: unknown[] | null;
};

/* Map phản hồi phẳng của Backend sang cấu trúc lồng trip/vehicle của locdz FE. */
export function mapBackendDriverTrip(
  raw: BackendDriverTripResponse
): DriverTripDetail {
  return {
    trip: {
      id: raw.tripId,
      tripCode: raw.tripCode,
      status: raw.tripStatus,
      routeId: raw.routeId,
      routeCode: raw.routeCode,
      routeName: raw.routeName,
      originAreaName: raw.originAreaName,
      destinationAreaName: raw.destinationAreaName,
      departureAt: raw.departureAt,
      expectedArrivalAt: raw.expectedArrivalAt,
      actualDepartureAt: raw.actualDepartureAt ?? undefined,
      actualArrivalAt: raw.actualArrivalAt ?? undefined,
      baseFareAmount: raw.baseFareAmount,
    },
    vehicle: raw.vehicleId
      ? {
          id: raw.vehicleId,
          plateNumber: raw.vehiclePlate ?? undefined,
          vehicleModel: raw.vehicleModel ?? undefined,
          passengerCapacity: raw.vehicleCapacity,
        }
      : undefined,
    assignmentStatus: raw.assignmentStatus,
    passengerCount: raw.passengerCount ?? 0,
    passengers: raw.passengers ?? undefined,
    acceptedAt: raw.acceptedAt,
    expectedRevenue: raw.expectedRevenue ?? 0,
    distanceKm: raw.distanceKm,
    durationMinutes: raw.durationMinutes,
    originProvince: raw.originAreaName,
    destinationProvince: raw.destinationAreaName,
  };
}
