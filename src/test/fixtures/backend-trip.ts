import type { BackendDriverTripResponse } from "@/api/driver/trips/api/_shared";

/* Factory cho phản hồi phẳng BackendDriverTripResponse của /me/driver-trips. */
export function makeBackendTrip(
  overrides: Partial<BackendDriverTripResponse> = {},
): BackendDriverTripResponse {
  return {
    tripId: "trip-1",
    tripCode: "VC-1001",
    companyId: "company-1",
    companyName: "Nhà xe Phương Nam",
    routeId: "route-1",
    routeCode: "HN-VINH",
    routeName: "Hà Nội - Vinh",
    originAreaName: "Hà Nội",
    destinationAreaName: "Vinh",
    distanceKm: 320,
    durationMinutes: 360,
    departureAt: "2026-01-15T08:00:00+07:00",
    expectedArrivalAt: "2026-01-15T14:00:00+07:00",
    actualDepartureAt: null,
    actualArrivalAt: null,
    baseFareAmount: 250000,
    driverWage: 50000,
    currency: "VND",
    tripStatus: "SCHEDULED",
    assignmentStatus: "ASSIGNED",
    assignedAt: "2026-01-10T08:00:00+07:00",
    acceptedAt: null,
    vehicleId: "vehicle-1",
    vehiclePlate: "29B-12345",
    vehicleModel: "Ford Transit",
    vehicleCapacity: 16,
    passengerCount: 5,
    expectedRevenue: 1250000,
    collectedRevenue: 0,
    passengers: null,
    ...overrides,
  };
}

/* Phản hồi /auth/login và /auth/refresh dùng chung cho test session/token. */
export function makeTokens(
  overrides: Partial<{
    tokenType: string;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> = {},
) {
  return {
    tokenType: "Bearer",
    accessToken: "access-1",
    refreshToken: "refresh-1",
    expiresIn: 3600,
    ...overrides,
  };
}

/* Bọc payload vào envelope { code, message, wsResponse }. */
export function envelope<T>(wsResponse: T, code = 0, message = "OK") {
  return { code, message, wsResponse };
}
